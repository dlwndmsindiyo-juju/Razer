import { Link } from "react-router-dom";
import { useState, type MouseEvent } from "react";
import type { HomeProduct } from "../../data/homeData";
import { getProductById } from "../../data/productData";
import { useProductStore } from "../../store/useProductStore";
import { useRequireMember } from "../../types/useRequireMember";

interface ProductCardProps {
    product: HomeProduct;
}

// 제품 탐색 · 신상품 · 가장 많이 사용하는 제품 공통 카드 (이미지 260 x 260 + 상품명 · 가격)
export const ProductCard = ({ product }: ProductCardProps) => {
    const requireMember = useRequireMember();
    const catalogProduct = getProductById(Number(product.id));
    const liked = useProductStore((state) => state.hearts.some(({ id }) => id === catalogProduct?.id));
    const toggleHeart = useProductStore((state) => state.toggleHeart);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleWishlist = async (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault(); // 나중에 카드 전체가 링크가 되어도 이동하지 않도록
        e.stopPropagation();
        if (saving || !catalogProduct || !requireMember("찜하기는 로그인 후 이용할 수 있어요.")) return;
        setSaving(true);
        setError("");
        try {
            await toggleHeart(catalogProduct);
        } catch {
            setError("찜 상태를 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            setSaving(false);
        }
    };

    // 할인율 (원가 · 판매가 숫자로 계산 · 원가가 더 클 때만)
    const toNumber = (value?: string) => Number((value ?? "").replace(/[^\d]/g, "")) || 0;
    const sale = toNumber(product.price);
    const original = toNumber(product.originalPrice);
    const discount = sale && original > sale ? Math.round((1 - sale / original) * 100) : null;

    const thumbContent = product.image ? (
        <img src={product.image} alt={product.name} className="product-card__image" loading="lazy" decoding="async" />
    ) : (
        <span className="product-card__no-image">Image</span>
    );

    return (
        <div className="product-card">
            <div className="product-card__thumb">
                {/* 이미지 영역 전체를 상세 링크로 (상품명 링크와 같은 주소 · 키보드 이동은 상품명 링크 하나로) */}
                {product.to ? (
                    <Link to={product.to} className="product-card__thumb-link" tabIndex={-1} aria-hidden="true">
                        {thumbContent}
                    </Link>
                ) : (
                    thumbContent
                )}

                {/* 뱃지 (이미지 왼쪽 위) · NEW = 커스터마이징 버튼 색 · 품절 = 회색 · 나머지(독점 등) = 메인 컬러 */}
                {product.badge && (() => {
                    const isNew = product.badge === "신규" || product.badge === "NEW";
                    const tone = isNew ? " is-new" : product.badge === "품절" ? " is-soldout" : "";
                    return <span className={"product-card__badge" + tone}>{isNew ? "NEW" : product.badge}</span>;
                })()}

                {/* 위시리스트 (public/icons/wishlist-normal · wishlist-active .svg) */}
                <button
                    type="button"
                    className="product-card__heart"
                    aria-label={liked ? "위시리스트에서 빼기" : "위시리스트에 담기"}
                    aria-pressed={liked}
                    disabled={saving || !catalogProduct}
                    onClick={handleWishlist}
                >
                    <img src={liked ? "/icons/wishlist-active.svg" : "/icons/wishlist-normal.svg"} alt="" />
                </button>
                {error && <p role="alert">{error}</p>}

                {/* 컬러칩 (있는 상품만) */}
                {product.colors && (
                    <ul className="product-card__colors">
                        {product.colors.map((color) => (
                            <li key={color} className="product-card__color" style={{ backgroundColor: color }} />
                        ))}
                    </ul>
                )}
            </div>

            {product.to ? (
                <Link to={product.to} className="product-card__name">{product.name}</Link>
            ) : (
                <strong className="product-card__name">{product.name}</strong>
            )}
            {/* 가격: 할인 상품은 상세 페이지와 같은 순서 (할인율 · 판매가 · 원가) */}
            <p className="product-card__price">
                {discount && <span className="product-card__discount">{discount}%</span>}
                <strong>{product.price}</strong>
                {discount && <del>{product.originalPrice}원</del>}
            </p>
        </div>
    );
};

