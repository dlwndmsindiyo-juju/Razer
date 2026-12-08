import { useEffect, useMemo, useRef, useState } from "react";
import { withoutPersonImages } from "../../data/personImages";
import { canUseProductDetailImage } from "../../data/productDetailImages";
import { Link, useNavigate, useParams } from "react-router-dom";
import { InlineToast } from "../../components/common/InlineToast";
import { Modal } from "../../components/common/Modal";
import { getBadgeLabel, getProductById, getSeriesTitle, isInCollection, productData } from "../../data/productData";
import { keyboardActions } from "../../data/detailData";
import { getKeyboardCustomizePath } from "../../data/keyboardPreview";
import { getKeyboardSoundSrc } from "../../data/keyboardSound";
import { getCustomConfig, getCustomPath } from "../../data/customData";
import { useCartStore } from "../../store/useCartStore";
import { useProductStore } from "../../store/useProductStore";
import { Breadcrumb } from "../../components/common/Breadcrumb";
import { useRequireMember } from "../../types/useRequireMember";
import { useMediaQuery } from "../../types/useMediaQuery";
import type { Product } from "../../types/product";
import { ImageOrText } from "../../components/common/ImageOrText";
import { ProductGallery } from "../../components/product/detail/ProductGallery";
import { ProductOptions } from "../../components/product/detail/ProductOptions";
import { ProductPurchaseDialog } from "../../components/product/detail/ProductPurchaseDialog";
import { ProductRail } from "../info/PageLayout";
import { ProductDetailContent } from "../../components/product/detail/ProductDetailContent";

const isSoldOut = (product: Product) => product.stockStatus === "outOfStock" || !!product.soldOut;

// 같은 모델(series)은 하나만
const uniqueSeries = (products: Product[]) => {
    const seen = new Set<string>();
    return products.filter((item) => {
        const key = item.series ?? String(item.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

// 추천 상품: 다른 카테고리의 구매 가능한 상품 (같이 쓰기 좋은 장비) · 카테고리를 번갈아 섞어서
const getRecommended = (product: Product) => {
    const pool = uniqueSeries(productData.filter((item) => item.category !== product.category && !isSoldOut(item) && item.price && item.summary));
    const byCategory = new Map<string, Product[]>();
    pool.forEach((item) => byCategory.set(item.category, [...(byCategory.get(item.category) ?? []), item]));
    const lists = [...byCategory.values()];
    const mixed: Product[] = [];
    for (let i = 0; mixed.length < 10 && lists.some((list) => list[i]); i += 1) {
        lists.forEach((list) => list[i] && mixed.push(list[i]));
    }
    return mixed.slice(0, 10);
};

// 제목 옆 배지 (Razer 굿즈 · 커스터마이징 · 사은품 증정 · 신규 · 품절) · 실제 데이터에 있는 것만
const getBadges = (product: Product) => {
    const labels: string[] = [];
    const badge = getBadgeLabel(product.badge);
    if (badge === "독점" || isInCollection(product, "exclusive")) labels.push("Razer 굿즈");
    if (product.category === "keyboards") labels.push("커스터마이징");
    if (badge && badge !== "독점") labels.push(badge);
    if (isSoldOut(product)) labels.push("품절");
    return [...new Set(labels)];
};

const badgeStyles: Record<string, string> = {
    신규: "new",
    "Razer 굿즈": "exclusive",
    "사은품 증정": "gift",
    커스터마이징: "custom",
};

// 할인율 (할인 전 가격이 있을 때만)
const getDiscount = (product: Product) =>
    product.price != null && product.originalPrice && product.originalPrice > product.price
        ? Math.round((1 - product.price / product.originalPrice) * 100)
        : null;

const ProductDetails = ({ product }: { product: Product }) => {
    const navigate = useNavigate();
    const isPhone = useMediaQuery("(max-width: 699px)");
    const isTablet = useMediaQuery("(699px < width <= 1399px)");
    const requireMember = useRequireMember();
    const addItem = useCartStore((state) => state.addItem);
    const inCart = useCartStore((state) => state.items.some(({ id }) => id === product.id));
    const liked = useProductStore((state) => state.hearts.some(({ id }) => id === product.id));
    const toggleHeart = useProductStore((state) => state.toggleHeart);
    const [savingHeart, setSavingHeart] = useState(false);
    const [count, setCount] = useState(1);
    const [previousProductId, setPreviousProductId] = useState(product.id);
    if (previousProductId !== product.id) {
        setPreviousProductId(product.id);
        setCount(1);
    }
    const [purchaseOpen, setPurchaseOpen] = useState(false);
    const [toast, setToast] = useState<{ text: string; cart?: boolean; info?: boolean } | null>(null);
    const soundRef = useRef<HTMLAudioElement | null>(null);

    const title = getSeriesTitle(product);
    const badges = getBadges(product);
    const images = useMemo(() => {
        // 사람이 크게 나온 연출 사진은 빼고 제품 사진만
        const gallery = withoutPersonImages([...new Set(product.gallery ?? [])]).filter(canUseProductDetailImage);
        return gallery.length > 0 ? gallery : [product.image].filter(canUseProductDetailImage);
    }, [product]);
    const galleryImages = [...new Set([product.image, ...images])].filter(canUseProductDetailImage);
    const displayImages = galleryImages.map((image) =>
        image === "/images/products/catalog/gallery-e455338b466f6952d0e58a7a.webp"
            ? "/images/products/catalog/gigantus-v2-pro-3xl-detail-cutout.png" : image,
    );
    const recommended = useMemo(() => getRecommended(product), [product]);
    const soundSrc = getKeyboardSoundSrc(product);
    // 커스터마이징: 키보드(3D) · 커스텀 가능한 마우스 · 마우스 패드 (data/customData)
    const custom = getCustomConfig(product);
    const customizeTo = getKeyboardCustomizePath(product) ?? (custom ? getCustomPath(product) : undefined);

    const soldOut = isSoldOut(product);
    const purchaseDisabled = soldOut || product.price == null;
    const discount = getDiscount(product);
    const total = product.price == null ? (soldOut ? "품절" : "가격 미정") : `${(product.price * count).toLocaleString("ko-KR")}원`;

    // 상품이 바뀌면 타건음 정지
    useEffect(() => {
        return () => {
            soundRef.current?.pause();
            soundRef.current = null;
        };
    }, [product.id]);

    // 알림 (2.5초 뒤 사라짐)
    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 2500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const toggleCart = () => {
        if (!requireMember("장바구니는 로그인 후 이용할 수 있어요.")) return;
        const cart = useCartStore.getState();
        if (cart.items.some(({ id }) => id === product.id)) {
            cart.removeItem(product.id);
            setToast({ text: "장바구니 담기를 취소했습니다." });
        } else {
            addItem(product, count);
            setToast({ text: "장바구니에 제품을 담았습니다.", cart: true });
        }
    };

    const buyNow = () => {
        if (!requireMember("구매는 로그인 후 이용할 수 있어요.")) return;
        setPurchaseOpen(true);
    };

    const cancelPurchase = () => {
        setPurchaseOpen(false);
        setToast({ text: "구매를 취소했습니다." });
    };

    const checkout = (variant: Product, quantity: number) => {
        setPurchaseOpen(false);
        navigate("/checkout?" + new URLSearchParams({ product: String(variant.id), quantity: String(quantity) }));
    };

    const playSound = () => {
        if (!soundSrc) return;
        soundRef.current?.pause();
        const audio = new Audio(soundSrc);
        soundRef.current = audio;
        audio.play().catch(() => {
            if (soundRef.current === audio) setToast({ text: "타건음을 재생하지 못했어요.", info: true });
        });
    };

    async function changeHeart() {
        if (savingHeart || !requireMember("찜하기는 로그인 후 이용할 수 있어요.")) return;
        setSavingHeart(true);
        try {
            await toggleHeart(product);
            setToast({ text: liked ? "찜하기를 취소했습니다." : "제품을 찜했습니다." });
        } catch {
            setToast({ text: "찜 상태를 저장하지 못했어요. 다시 시도해 주세요.", info: true });
        } finally {
            setSavingHeart(false);
        }
    }

    const wishlistButton = (className: string) => (
        <button type="button" className={className} aria-label="찜하기" aria-pressed={liked}
            disabled={savingHeart} onClick={changeHeart}>
            <img src={liked ? "/icons/wishlist-active.svg" : "/icons/wishlist-normal.svg"} alt="" />
        </button>
    );

    return (
        <div className="product-detail">
            <div className="product-detail__top">
                {/* 왼쪽 위: 이미지 */}
                <div className="product-detail__gallery">
                    <ProductGallery key={product.id} images={displayImages} alt={product.title}>
                        {wishlistButton("pd-gallery__wishlist")}
                        {(soundSrc || customizeTo) && (
                            <div className="pd-gallery__actions">
                                {soundSrc ? (
                                    <button type="button" className="pd-gallery__sound" onClick={playSound}>
                                        <ImageOrText src={keyboardActions.soundIcon} alt="" label="" />
                                        {keyboardActions.soundLabel}
                                    </button>
                                ) : <span />}
                                {customizeTo && (
                                    <Link to={customizeTo} className="pd-gallery__customize">
                                        {keyboardActions.customizeLabel}
                                    </Link>
                                )}
                            </div>
                        )}
                    </ProductGallery>
                </div>

                {/* 오른쪽: 위(상품명 · 가격 · 옵션) / 아래(사은품 · 수량 · 구매) */}
                <div className="product-detail__right">
                    <div className="product-detail__mobile-path"><Breadcrumb inline /></div>
                    <div className="product-detail__head">
                        <h1 className="product-detail__title">{product.title}</h1>
                        {badges.map((badge) => (
                            <span key={badge} className="product-detail__badge" data-variant={badgeStyles[badge]}>
                                {badge === "신규" ? "NEW" : badge}
                            </span>
                        ))}
                    </div>

                    {/* 가격 (할인 중이면 할인율 · 할인가 · 원래 가격) */}
                    {product.price != null && (
                        <p className="product-detail__price">
                            {discount && <span className="product-detail__discount">{discount}%</span>}
                            <strong>{product.price.toLocaleString("ko-KR")}원</strong>
                            {discount && <del>{product.originalPrice!.toLocaleString("ko-KR")}원</del>}
                        </p>
                    )}

                    <ProductOptions product={product} selectOptions={isTablet} />

                    <div className="product-detail__bottom">
                        <div className="product-detail__purchase-panel">
                            <div className="product-detail__buy">
                                <div className="pd-qty" aria-label="수량">
                                    <button type="button" aria-label="수량 줄이기" disabled={purchaseDisabled || count <= 1} onClick={() => setCount((n) => Math.max(1, n - 1))}>
                                        -
                                    </button>
                                    <span aria-live="polite">{count}</span>
                                    <button type="button" aria-label="수량 늘리기" disabled={purchaseDisabled || count >= 99} onClick={() => setCount((n) => Math.min(99, n + 1))}>
                                        +
                                    </button>
                                </div>
                                <p className="product-detail__total" aria-label="총 가격">
                                    <span className="product-detail__total-label">총 주문 금액</span>
                                    <strong>{total}</strong>
                                </p>
                            </div>

                            <div className="product-detail__actions">
                                {wishlistButton("product-detail__wishlist")}
                                <button type="button" className="product-detail__cart" aria-label="장바구니에 추가" aria-pressed={inCart}
                                    disabled={purchaseDisabled && !inCart} onClick={toggleCart}>
                                    <img src="/icons/cart-mobile.svg" alt="" />
                                    <span className="product-detail__cart-label">장바구니</span>
                                </button>
                                <button type="button" className="product-detail__purchase" disabled={purchaseDisabled} onClick={buyNow}>
                                    {soldOut ? "품절" : product.price == null ? "구매 불가" : product.stockStatus === "preOrderStock" ? "예약 구매하기" : "구매하기"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 추천 상품 (다른 카테고리 · 카드 슬라이드) */}
            {recommended.length > 0 && (
                <section className="product-detail__recommend">
                    <h2 className="product-detail__recommend-title">추천 상품</h2>
                    <ProductRail products={recommended} title="추천 상품" />
                </section>
            )}

            {/* 상품 상세 (사양 + 이미지) */}
            <section className="product-detail__content">
                <h2 className="product-detail__content-title">상품 상세</h2>
                <ProductDetailContent product={product} title={title} images={images} />
            </section>

            {purchaseOpen && (isPhone
                ? <ProductPurchaseDialog key={product.id} product={product} quantity={count}
                    onClose={cancelPurchase} onPurchase={checkout} />
                : <Modal title="구매하시겠습니까?" size="sm" onClose={cancelPurchase}
                    actions={<div className="pd-purchase-confirm">
                        <button type="button" className="modal__btn" onClick={cancelPurchase}>제품 더 둘러보기</button>
                        <button type="button" className="modal__btn modal__btn--primary" onClick={() => checkout(product, count)}>바로 구매하기</button>
                    </div>} />)}

            {toast && <InlineToast floating text={toast.text} tone={toast.info ? "info" : "success"}
                onClose={() => setToast(null)} action={toast.cart && <Link to="/cart">장바구니 보기</Link>} />}
        </div>
    );
};

export const ProductsDetail = () => {
    const { category, productId } = useParams();
    const product = /^\d+$/.test(productId ?? "") ? getProductById(Number(productId)) : undefined;
    if (!product || category !== product.category) {
        return (
            <section className="product-detail product-detail--empty">
                <h1>상품을 찾을 수 없어요.</h1>
                <Link to="/search">전체 상품 보기</Link>
            </section>
        );
    }
    return <ProductDetails product={product} />;
};
