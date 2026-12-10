import { createContext, Fragment, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useProductStore } from "../store/useProductStore";
import { useCartStore } from "../store/useCartStore";
import { getProductById } from "../data/productData";
import { formatPrice } from "../data/searchData";
import { formatSavedProductOptions } from "../data/detailData";
import { bestProductIds } from "../data/homeData";
import { supportPath } from "../data/collabData";
import { firstOrderShippingCoupon, getFreeShippingBenefit, gradeCouponLabel, gradeRewards, membershipGrades, welcomeCoupon } from "../data/membershipData";
import { useCommerceStore } from "../store/useCommerceStore";
import {
    RECENT_ORDER_COUNT,
    formatPayment,
    maskAddress,
    maskPhone,
    maskSerial,
    warrantyLabel,
    warrantyText,
    formatOrderDate,
    formatOrderNumber,
    isCancelStatus,
    confirmAvailableAt,
    resolveOrderStatus,
    mypageTabs,
    orderActionLabel,
    orderFilters,
    type MypageTab,
    type OrderFilter,
} from "../types/mypageData";
import { ImageOrText } from "../components/common/ImageOrText";
import { AccountSettings } from "../components/mypage/AccountSettings";
import { accountSections, type AccountSection } from "../data/accountSections";
import { BoxIcon, CartIcon, ChevronIcon, HeartIcon, TruckIcon } from "../components/mypage/MypageIcons";
import type { Order, Product, RegisteredProduct } from "../types/product";
import type { SupportRequest } from "../types/auth";
import { ConfirmModal, RegisterModal, ReturnModal, SupportModal, TrackingModal } from "../components/mypage/MypageModals";
import { registerProductNames, useRegisterProduct, type RegisterValues } from "../types/useRegisterProduct";
import { InlineToast } from "../components/common/InlineToast";
import { SortDropdown } from "../components/search/SortDropdown";

// 마이페이지 팝업 (어디서 눌러도 MyPage 가 띄움)
type MypageModal =
    | { type: "tracking"; order: Order }
    | { type: "return"; order: Order }
    | { type: "register"; item?: RegisteredProduct }
    | { type: "support"; item: RegisteredProduct }
    | { type: "done"; title: string; text: string }
    | null;
const ModalContext = createContext<(modal: MypageModal) => void>(() => {});

// 섹션 제목 + 오른쪽 "전체 … 보기 >" 링크
const SectionHead = ({ title, more }: { title: string; more?: { to: string; label: string } }) => (
    <div className="mypage__section-head">
        <h2 className="mypage__section-title">{title}</h2>
        {more && (
            <Link to={more.to} className="mypage__more" aria-label={more.label}>
                <span className="mypage__more-label">{more.label}</span>
                <span className="mypage__chevron">
                    <ChevronIcon />
                </span>
            </Link>
        )}
    </div>
);

// 나의 쇼핑 현황 (최근 주문 · 배송 중 · 배송 완료 · 찜한 제품)
const StatsBoard = ({ orders, likes }: { orders: Order[]; likes: number }) => {
    const stats: { label: string; value: number; icon: ReactNode; highlight?: boolean; to?: string }[] = [
        { label: "최근 주문", value: orders.length, icon: <CartIcon />, to: "/mypage?tab=orders" },
        { label: "배송 중", value: orders.filter((o) => o.status === "배송 중").length, icon: <TruckIcon />, highlight: true, to: "/mypage?tab=orders" },
        { label: "배송 완료", value: orders.filter((o) => o.status === "배송 완료").length, icon: <BoxIcon />, to: "/mypage?tab=orders" },
        { label: "찜한 제품", value: likes, icon: <HeartIcon />, to: "/mypage?view=wishlist" },
    ];
    return (
        <ul className="mypage__stats">
            {stats.map((stat) => (
                <li key={stat.label} className="mypage__stat">
                    {stat.to && <Link to={stat.to} className="mypage__stat-link" aria-label={`${stat.label} 보기`} />}
                    <span className="mypage__stat-icon">{stat.icon}</span>
                    <span className="mypage__stat-label">{stat.label}</span>
                    <strong className={`mypage__stat-value ${stat.highlight && stat.value > 0 ? "is-highlight" : ""}`}>
                        {stat.value}
                    </strong>
                </li>
            ))}
        </ul>
    );
};

// 주문 상세 주소
const orderDetailPath = (id: number) => `/mypage?tab=orders&order=${id}`;

// 상태별 버튼: 배송 중 → 배송 조회 팝업 · 배송 완료 → 반품 신청 팝업 · 취소/반품 → 주문 상세
// 구매 확정 (테스트 주문 · 배송 중 2일 뒤부터 누를 수 있음)
const ConfirmPurchaseButton = ({ order }: { order: Order }) => {
    const confirmOrder = useCommerceStore((state) => state.confirmOrder);
    const [state, setState] = useState<"idle" | "sending" | "error">("idle");
    const availableAt = confirmAvailableAt(order);
    if (availableAt === undefined) return null;
    const ready = Date.now() >= availableAt;
    const opensOn = formatOrderDate(new Date(availableAt).toISOString());
    return (
        <button type="button" className="mypage__line-btn mypage__confirm-btn" disabled={!ready || state === "sending"}
            title={ready ? undefined : `${opensOn}부터 구매 확정할 수 있어요`}
            onClick={() => {
                setState("sending");
                confirmOrder(order.id).then(() => setState("idle")).catch(() => setState("error"));
            }}>
            {state === "sending" ? "처리 중…" : state === "error" ? "다시 시도" : ready ? "구매 확정" : `${opensOn.slice(5)} 구매 확정`}
        </button>
    );
};

const OrderAction = ({ order }: { order: Order }) => {
    const open = useContext(ModalContext);
    if (order.test) return <ConfirmPurchaseButton order={order} />;
    const label = orderActionLabel(order.status);
    if (isCancelStatus(order.status)) {
        return (
            <Link to={orderDetailPath(order.id)} className="mypage__line-btn">
                {label}
            </Link>
        );
    }
    return (
        <button type="button" className="mypage__line-btn" onClick={() => open({ type: order.status === "배송 완료" ? "return" : "tracking", order })}>
            {label}
        </button>
    );
};

// 주문 한 건 (날짜 · 주문번호 · 상품 · 상태 · 버튼)
const OrderCard = ({ order }: { order: Order }) => {
    const item = order.items[0];
    const rest = order.items.length - 1;
    const to = item ? `/products/${item.category}/${item.id}` : "/";
    const isShipping = order.status === "배송 중";
    return (
        <div className="order-card">
            <header className="order-card__head">
                <strong className="order-card__date">{formatOrderDate(order.date)}</strong>
                <span className="order-card__number">주문번호 {formatOrderNumber(order.id, order.test)}</span>
                <Link to={orderDetailPath(order.id)} className="order-card__detail">
                    주문 상세
                    <span className="mypage__chevron">
                        <ChevronIcon />
                    </span>
                </Link>
            </header>

            {item && (
                <div className="order-card__body">
                    <Link to={to} className="order-card__thumb" aria-label={`${item.title} 상세 보기`}>
                        <ImageOrText src={item.image} alt="" label="Image" />
                    </Link>
                    <div className="order-card__info">
                        <Link to={to} className="order-card__name">
                            {item.title.split(" - ")[0]}
                            {rest > 0 && ` 외 ${rest}개`}
                        </Link>
                        <p className="order-card__option">
                            {[formatSavedProductOptions(item.size), `수량 ${item.count}개`].filter(Boolean).join(" · ")}
                        </p>
                        <strong className="order-card__price">{order.price.toLocaleString("ko-KR")}원</strong>
                    </div>
                    <span className={`order-card__status ${isCancelStatus(order.status) ? "is-cancel" : ""} ${order.status === "배송 완료" ? "is-done" : ""}`}>
                        <span className="order-card__status-icon">{isShipping ? <TruckIcon /> : <BoxIcon />}</span>
                        {order.status}
                    </span>
                    {/* 버튼: 모바일은 주문 상세 + 상태 버튼 두 개 (PC 는 주문 상세가 위 줄 오른쪽) */}
                    <div className="order-card__actions">
                        <Link to={orderDetailPath(order.id)} className="mypage__line-btn order-card__detail-btn">주문 상세</Link>
                        <OrderAction order={order} />
                    </div>
                </div>
            )}
        </div>
    );
};

// 주문 목록 + 상태 필터 (전체 · 배송 중 · 배송 완료 · 취소·반품)
const OrderList = ({ orders, limit }: { orders: Order[]; limit?: number }) => {
    const [filter, setFilter] = useState<OrderFilter>("all");
    const current = orderFilters.find((f) => f.key === filter) ?? orderFilters[0];
    const list = orders.filter((order) => current.match(order.status)).slice(0, limit);

    return (
        <>
            <div className="mypage__filters" role="tablist" aria-label="주문 상태">
                {orderFilters.map((f) => (
                    <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={filter === f.key}
                        className={`mypage__filter ${filter === f.key ? "is-active" : ""}`}
                        onClick={() => setFilter(f.key)}
                    >
                        {f.label} {orders.filter((order) => f.match(order.status)).length}
                    </button>
                ))}
            </div>

            {orders.length === 0 ? (
                <p className="mypage__empty">아직 주문 내역이 없어요.</p>
            ) : list.length > 0 ? (
                <div className="mypage__orders">
                    {list.map((order) => (
                        <OrderCard key={order.id} order={order} />
                    ))}
                </div>
            ) : (
                <p className="mypage__empty">해당하는 주문이 없어요.</p>
            )}
        </>
    );
};

// 상품 카드 목록 (이미지 · 이름 · 가격 · 장바구니에 담기)
const isSoldOut = (product: Product) => Boolean(product.soldOut) || product.stockStatus === "outOfStock";

const ProductGrid = ({ products, selection }: { products: Product[]; selection?: { ids: number[]; toggle: (id: number) => void } }) => {
    const addItem = useCartStore((state) => state.addItem);
    // 담은 상품: 버튼을 메인 컬러로 (문구는 그대로) + 토스트 알림
    const [added, setAdded] = useState<number[]>([]);
    const [toast, setToast] = useState("");
    const toastTimer = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(toastTimer.current), []);

    const handleAdd = (product: Product) => {
        addItem(getProductById(product.id) ?? product);
        setAdded((current) => (current.includes(product.id) ? current : [...current, product.id]));
        setToast("");
        window.clearTimeout(toastTimer.current);
        // 같은 문구라도 다시 뜨도록 한 박자 뒤에 표시 · 3초 뒤 자동으로 닫힘
        window.setTimeout(() => setToast("장바구니에 담았어요."), 0);
        toastTimer.current = window.setTimeout(() => setToast(""), 3000);
    };

    return (
        <>
        <ul className={selection ? "mypage__wishlist-grid" : "mypage__best"}>
            {products.map((product) => {
                const to = `/products/${product.category}/${product.id}`;
                const canBuy = product.price !== null && !isSoldOut(product);
                return (
                    <li key={product.id} className="mypage__best-item">
                        {selection && (
                            <input className="mypage__wishlist-select" type="checkbox" aria-label={`${product.title} 선택`}
                                checked={selection.ids.includes(product.id)} onChange={() => selection.toggle(product.id)} />
                        )}
                        <Link to={to} className="mypage__best-thumb" aria-label={`${product.title} 상세 보기`}>
                            <ImageOrText src={product.image} alt="" label="Image" />
                        </Link>
                        <Link to={to} className="mypage__best-name" title={product.title}>
                            {product.title}
                        </Link>
                        <strong className="mypage__best-price">{formatPrice(product)}</strong>
                        <button type="button" className={`mypage__cart-btn${canBuy && added.includes(product.id) ? " is-added" : ""}`}
                            disabled={!canBuy} onClick={() => handleAdd(product)}>
                            {!canBuy ? "구매 불가" : "장바구니에 담기"}
                        </button>
                    </li>
                );
            })}
        </ul>
        <InlineToast floating text={toast} onClose={() => { window.clearTimeout(toastTimer.current); setToast(""); }}
            action={<Link to="/cart">장바구니 보기</Link>} />
        </>
    );
};

// 함께 둘러볼 장비 (베스트 상품 4개)
// 함께 둘러볼 장비: PC 4개 (5번째부터 숨김) · 태블릿은 전부 가로 슬라이드
const bestProducts = bestProductIds.flatMap((id) => getProductById(id) ?? []);

// 회색 상자 (주문 상세 · 등록 제품 · 위시리스트)
const Panel = ({ title, icon, children }: { title: ReactNode; icon?: ReactNode; children: ReactNode }) => (
    <section className="mypage__panel">
        <h3 className="mypage__panel-title">
            {icon && <span className="mypage__panel-icon">{icon}</span>}
            {title}
        </h3>
        {children}
    </section>
);

const wishlistSorts = [
    { id: "newest", label: "최근 담은 순" },
    { id: "oldest", label: "오래된 순" },
] as const;

function Wishlist({ products }: { products: Product[] }) {
    const removeHearts = useProductStore((state) => state.removeHearts);
    const [sort, setSort] = useState<(typeof wishlistSorts)[number]["id"]>("newest");
    const [hideSoldOut, setHideSoldOut] = useState(false);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [removing, setRemoving] = useState(false);
    const [toast, setToast] = useState("");
    const visible = products.map((product) => getProductById(product.id) ?? product)
        .filter((product) => !hideSoldOut || !isSoldOut(product));
    if (sort === "newest") visible.reverse();
    const ids = visible.map(({ id }) => id);
    const selected = ids.filter((id) => selectedIds.includes(id));
    const selectedCount = selected.length;
    const allSelected = ids.length > 0 && selectedCount === ids.length;

    const removeSelected = async () => {
        if (!selectedCount || removing) return;
        setRemoving(true);
        try {
            await removeHearts(selected);
            setSelectedIds((current) => current.filter((id) => !selected.includes(id)));
            setToast("선택한 제품을 위시리스트에서 삭제했습니다.");
        } catch {
            setToast("선택한 제품을 삭제하지 못했습니다.");
        } finally {
            setRemoving(false);
        }
    };

    return (
        <section className="mypage__section">
            <Panel title="위시리스트">
                <div className="mypage__wishlist-controls">
                    <div className="mypage__wishlist-checks">
                        <label>
                            <input type="checkbox" checked={allSelected} disabled={!ids.length}
                                onChange={() => setSelectedIds((current) => allSelected
                                    ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])])} />
                            전체선택
                        </label>
                        <label>
                            <input type="checkbox" checked={hideSoldOut} onChange={(event) => setHideSoldOut(event.target.checked)} />
                            품절 제외
                        </label>
                    </div>
                    <SortDropdown value={sort} options={wishlistSorts} onChange={setSort} />
                </div>
                {visible.length > 0 ? <ProductGrid products={visible} selection={{
                    ids: selectedIds,
                    toggle: (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]),
                }} /> : (
                    <>
                        <p className="mypage__sub mypage__sub--lg">{products.length ? "구매 가능한 찜한 제품이 없습니다." : "아직 찜한 제품이 없습니다."}</p>
                        {!products.length && <Link to="/search" className="mypage__primary-btn">제품 둘러보기</Link>}
                    </>
                )}
                {products.length > 0 && (
                    <div className="mypage__wishlist-actions">
                        <button type="button" className="mypage__line-btn" disabled={!selectedCount || removing} onClick={removeSelected}>
                            {removing ? "삭제 중…" : "선택 삭제"}
                        </button>
                    </div>
                )}
            </Panel>
            <InlineToast floating text={toast} onClose={() => setToast("")} />
        </section>
    );
}

// 주문 상세 (/mypage?tab=orders&order=주문번호)
const OrderDetail = ({ order }: { order: Order }) => {
    const open = useContext(ModalContext);
    const done = order.status === "배송 완료";
    const shipping = order.status === "배송 중";
    const statusLine = done
        ? `배송 완료 · ${order.deliveredAt ? formatOrderDate(order.deliveredAt) : "완료일 확인 중"}`
        : shipping
          ? `배송 중 · ${order.carrier ?? "배송사 확인 중"}`
          : order.status;
    const receiver = order.receiver;

    return (
        <section className="mypage__section mypage__order-detail">
            <div className="mypage__section-head">
                <h2 className="mypage__section-title">주문 상세</h2>
                <Link className="mypage__order-back" to="/mypage?tab=orders">
                    <span className="mypage__chevron"><img src="/icons/ui/chevron-left.svg" alt="" /></span>
                    주문 내역
                </Link>
            </div>
            <p className="mypage__meta">
                <span className="mypage__meta-date">{formatOrderDate(order.date)}</span>
                <span className="mypage__meta-sep"> · </span>
                <span>주문번호 {formatOrderNumber(order.id, order.test)}</span>
            </p>

            <div className="mypage__panels">
                <Panel title="주문 상품">
                    <ul className="mypage__order-items">
                        {order.items.map((item) => (
                            <li key={item.id} className="mypage__order-item">
                                <Link to={`/products/${item.category}/${item.id}`} className="mypage__item-thumb" aria-label={`${item.title} 상세 보기`}>
                                    <ImageOrText src={item.image} alt="" label="Image" />
                                </Link>
                                <div className="mypage__item-info">
                                    <Link to={`/products/${item.category}/${item.id}`} className="mypage__item-name">
                                        {item.title.split(" - ")[0]}
                                    </Link>
                                    <p className="mypage__item-option">{[formatSavedProductOptions(item.size), `수량 ${item.count}`].filter(Boolean).join(" · ")}</p>
                                    {typeof item.price === "number" && (
                                        <strong className="mypage__item-price">{(item.price * item.count).toLocaleString("ko-KR")}원</strong>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </Panel>

                {(!order.test || order.status === "배송 중" || order.status === "배송 완료") && <Panel title="배송 정보">
                    <p className={`mypage__status-line ${isCancelStatus(order.status) ? "is-cancel" : ""}`}>{statusLine}</p>
                    <p className="mypage__sub">
                        {done ? (
                            "배송 완료 내역"
                        ) : (
                            <>
                                배송 예정일 · {order.expectedAt ? formatOrderDate(order.expectedAt) : "확인 중"}
                                <span className="text-line">택배사 · {order.trackingNumber ? `송장번호 ${order.trackingNumber}` : "송장번호 업데이트 대기"}</span>
                            </>
                        )}
                    </p>
                    {!isCancelStatus(order.status) && (
                        <button type="button" className="mypage__line-btn mypage__panel-btn" onClick={() => open({ type: "tracking", order })}>
                            배송 조회
                        </button>
                    )}
                </Panel>}

                <Panel title="결제·수령 정보">
                    <p className="mypage__pay">
                        {order.test ? "테스트 주문 금액" : "결제금액"} {order.price.toLocaleString("ko-KR")}원{!order.test && ` · ${formatPayment(order.payment)}`}
                    </p>
                    {!!order.welcomeCouponDiscount && <p className="mypage__sub">
                        {welcomeCoupon.name} 적용 · −{order.welcomeCouponDiscount.toLocaleString("ko-KR")}원
                    </p>}
                    {!!order.firstOrderShippingDiscount && <p className="mypage__sub">
                        {firstOrderShippingCoupon.name} 적용 · −{order.firstOrderShippingDiscount.toLocaleString("ko-KR")}원
                    </p>}
                    {!!order.gradeCouponDiscount && <p className="mypage__sub">
                        등급 할인쿠폰 적용 · −{order.gradeCouponDiscount.toLocaleString("ko-KR")}원
                    </p>}
                    {!!order.pointsUsed && <p className="mypage__sub">적립금 사용 · −{order.pointsUsed.toLocaleString("ko-KR")}원</p>}
                    {!!order.pointsEarned && <p className="mypage__sub">
                        {order.status === "반품" ? "반품 적립금 차감" : "구매 적립금"} · {order.pointsEarned.toLocaleString("ko-KR")}원
                    </p>}
                    <p className="mypage__sub">
                        {receiver ? (
                            <>
                                {receiver.name} · {maskPhone(receiver.phone)}
                                <span className="text-line">{maskAddress(receiver.address)}</span>
                                {receiver.memo && <span className="text-line">배송 메모 · {receiver.memo}</span>}
                            </>
                        ) : (
                            order.test ? "테스트 주문입니다." : "수령 정보 확인 중"
                        )}
                    </p>
                </Panel>
            </div>

            <div className="mypage__actions">
                {!order.test && !isCancelStatus(order.status) && (
                    <Link to={supportPath} className="mypage__line-btn">
                        취소 가능 여부 문의
                    </Link>
                )}
                {(done || order.test) && (
                    <button type="button" className="mypage__line-btn" onClick={() => open({ type: "return", order })}>
                        반품·교환 신청
                    </button>
                )}
                <ConfirmPurchaseButton order={order} />
                <Link to="/mypage?tab=orders" className="mypage__line-btn">
                    목록으로
                </Link>
            </div>
        </section>
    );
};

// 등록 제품 한 개
const RegisteredItem = ({ item }: { item: RegisteredProduct }) => {
    const open = useContext(ModalContext);
    const product = getProductById(item.id);
    const to = product ? `/products/${product.category}/${product.id}` : undefined;
    const thumb = <ImageOrText src={item.image ?? product?.image} alt="" label="Image" />;
    return (
        <li className="mypage__registered">
            <div className="mypage__order-item">
                {to ? (
                    <Link to={to} className="mypage__item-thumb" aria-label={`${item.title} 상세 보기`}>
                        {thumb}
                    </Link>
                ) : (
                    <span className="mypage__item-thumb">{thumb}</span>
                )}
                <div className="mypage__item-info">
                    <strong className="mypage__item-name">{item.title.split(" - ")[0]}</strong>
                    {item.option && <p className="mypage__item-option">{item.option}</p>}
                    <p className="mypage__serial">시리얼 번호 · {maskSerial(item.serial)}</p>
                </div>
            </div>
            <p className={`mypage__status-line ${item.warranty === "expired" ? "is-cancel" : ""}`}>
                보증 정보 · {warrantyLabel[item.warranty]}
            </p>
            <p className="mypage__sub">{warrantyText(item.warranty, item.purchasedAt, item.warrantyUntil)}</p>
            <div className="mypage__actions mypage__actions--panel">
                {item.warranty === "pending" && (
                    <button type="button" className="mypage__line-btn" onClick={() => open({ type: "register", item })}>
                        구매 증빙 등록
                    </button>
                )}
                <button type="button" className="mypage__line-btn" onClick={() => open({ type: "support", item })}>
                    지원 요청
                </button>
                <button type="button" className="mypage__line-btn" onClick={() => open({ type: "register", item })}>
                    등록 정보 수정
                </button>
            </div>
        </li>
    );
};

// 제품 등록 모델명 자동완성 (상품 이름 앞부분 · 중복 제거)

// 마이페이지 (/mypage?tab=home|orders|warranty|account)
// - 주문 상세: /mypage?tab=orders&order=주문번호
// - 위시리스트: /mypage?view=wishlist (탭은 마이페이지)
export const MyPage = () => {
    const { user, authReady } = useAuthStore();
    const { hearts, orderList, registeredList } = useProductStore();
    const commerce = useCommerceStore((state) => state.account);
    const [searchParams, setSearchParams] = useSearchParams();
    const { pathname, search, hash, key } = useLocation();
    const tabsRef = useRef<HTMLDivElement>(null);
    const [modal, setModal] = useState<MypageModal>(null);
    const [toast, setToast] = useState(""); // 모바일 접수 안내 (지원 요청)
    const registerProduct = useRegisterProduct();
    const tabParam = searchParams.get("tab");
    const tab: MypageTab = mypageTabs.some((t) => t.key === tabParam) ? (tabParam as MypageTab) : "home";
    const orderParam = searchParams.get("order");
    const isWishlist = tab === "home" && searchParams.get("view") === "wishlist";
    const sectionParam = searchParams.get("section");
    const section: AccountSection = accountSections.some((x) => x.key === sectionParam) ? (sectionParam as AccountSection) : "basic";

    // 탭 · 주문 상세 · 위시리스트로 바뀌면 맨 위부터
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [tab, orderParam, isWishlist, section]);

    const userId = user?.uid;
    const activeTab = isWishlist ? "wishlist" : tab;
    useEffect(() => {
        const tabs = tabsRef.current;
        if (!authReady || !userId || !tabs || tabs.scrollWidth <= tabs.clientWidth) return;
        const selected = tabs.querySelector<HTMLElement>('[aria-current="page"]');
        if (!selected) return;

        const bounds = tabs.getBoundingClientRect();
        const selectedBounds = selected.getBoundingClientRect();
        const left = tabs.scrollLeft + selectedBounds.left - bounds.left - (bounds.width - selectedBounds.width) / 2;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        tabs.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    }, [authReady, userId, activeTab]);

    useEffect(() => {
        if (!authReady || !userId || tab !== "coupons" || hash !== "#coupon-box") return;
        const couponBox = document.getElementById("coupon-box");
        couponBox?.focus({ preventScroll: true });
        couponBox?.scrollIntoView({ block: "start" });
    }, [authReady, userId, tab, hash, key]);

    // 로그인 확인 전에는 대기, 비로그인이면 로그인 페이지로
    useEffect(() => {
        if (!authReady || !userId || !["orders", "coupons", "warranty", "account"].includes(tab)) return;
        const refresh = () => { void useCommerceStore.getState().load().catch(() => undefined); };
        refresh();
        window.addEventListener("focus", refresh);
        return () => window.removeEventListener("focus", refresh);
    }, [authReady, userId, tab, orderParam]);

    if (!authReady) return null;
    if (!user) return <Navigate to="/login" state={{ from: pathname + search + hash }} replace />;

    // 계정의 실제 주문만 (최신 주문이 위로)
    // 테스트 주문은 날짜에 따라 배송 중으로 보여줌 (types/mypageData resolveOrderStatus)
    const orders = [...(commerce?.orders ?? orderList)].map((order) => resolveOrderStatus(order)).sort((a, b) => b.date.localeCompare(a.date));
    const name = user.nickname || user.name || "Razer 회원";
    const grade = membershipGrades[commerce?.membership.grade ?? user.membershipGrade ?? "welcome"] ?? membershipGrades.welcome;
    const usedWelcomeCoupon = orders.some(({ welcomeCouponDiscount }) => welcomeCouponDiscount);
    const recurringFreeShipping = getFreeShippingBenefit({ ...user, membershipGrade: commerce?.membership.grade ?? user.membershipGrade }, orders.length) === "membership";
    const shippingCouponStatus = orders.some(({ firstOrderShippingDiscount }) => firstOrderShippingDiscount)
        ? "사용 완료"
        : orders.length === 0 ? "사용 가능 · 첫 주문 결제 시 자동 적용" : "첫 주문 완료 · 사용 기간 종료";
    const changeTab = (key: MypageTab) => setSearchParams(key === "home" ? {} : { tab: key });
    const detailOrder = tab === "orders" && orderParam ? orders.find((o) => String(o.id) === orderParam) : undefined;
    const closeModal = () => setModal(null);

    const addRequest = async (request: Omit<SupportRequest, "id" | "createdAt">, done: { title: string; text: string }) => {
        await useCommerceStore.getState().addRequest(request);
        // 모바일 지원 요청: 팝업 대신 목록 아래 안내 상자 (시안)
        if (request.type === "support" && window.matchMedia("(max-width: 699px)").matches) {
            setModal(null);
            setToast("지원 요청을 접수했습니다");
            return;
        }
        setModal({ type: "done", ...done });
    };

    // 제품 등록 · 수정 → 계정 문서의 registeredProducts (화면 목록도 바로 갱신)
    const saveRegistered = async (prev: RegisteredProduct | undefined, values: RegisterValues) => {
        await registerProduct(prev, values);
        setModal(
            values.proof
                ? { type: "done", title: "구매 증빙을 첨부했어요", text: "확인 후 보증 적용 여부를 이메일로 안내해 드려요." }
                : null,
        );
    };

    return (
        <ModalContext.Provider value={setModal}>
        <div className="mypage">
            {/* 프로필 */}
            <section className="mypage__profile">
                <div className="mypage__container mypage__profile-inner">
                    <span className="mypage__avatar">
                        {user.profile ? <img src={user.profile} alt="" /> : <img src="/icons/user.svg" alt="" className="mypage__avatar-default" />}
                    </span>
                    <h1 className="mypage__name">{name}님 <span className="mypage__grade">
                        {"badge" in grade && <img src={grade.badge} width={16} height={16} alt="" />}
                        {grade.label}
                    </span></h1>
                    <button type="button" className={`mypage__line-btn mypage__profile-btn${tab !== "home" || isWishlist ? " mypage__profile-btn--mobile" : ""}`}
                        onClick={() => setSearchParams({ tab: "account", section: "profile" })}>
                        프로필 설정
                    </button>
                </div>
            </section>

            {/* 탭 */}
            <div role="navigation" className="mypage__tabs" aria-label="마이페이지 메뉴">
                <div className="mypage__container mypage__tabs-inner" ref={tabsRef}>
                    {mypageTabs.map((t) => (
                        <Fragment key={t.key}>
                            {t.key === "account" && (
                                <Link to="/mypage?view=wishlist" className={`mypage__tab${isWishlist ? " is-active" : ""}`}
                                    aria-current={isWishlist ? "page" : undefined}>위시리스트</Link>
                            )}
                            <button
                                type="button"
                                className={`mypage__tab ${!isWishlist && tab === t.key ? "is-active" : ""}`}
                                aria-current={!isWishlist && tab === t.key ? "page" : undefined}
                                onClick={() => changeTab(t.key)}
                            >
                                {t.label}
                            </button>
                        </Fragment>
                    ))}
                </div>
            </div>

            <div className="mypage__container mypage__content">
                {tab === "coupons" && <section className="mypage__section" id="coupon-box" tabIndex={-1} aria-label="쿠폰함">
                    <SectionHead title="쿠폰함" />
                    {commerce && <p className="mypage__sub">누적 구매 실적 {commerce.membership.spend.toLocaleString("ko-KR")}원 · 보유 적립금 {commerce.membership.points.toLocaleString("ko-KR")}원</p>}
                    {(() => {
                        // 쿠폰 목록: 사용 여부는 주문 · 회원 정보에서 계산 → 결제에 쓰면 다음에 열 때 자동으로 사용 완료 칸으로
                        const coupons: { key: string; used: boolean; usedAt?: string; node: ReactNode }[] = [];
                        if (user.welcomeCouponIssuedAt) {
                            coupons.push({
                                key: "welcome", used: usedWelcomeCoupon,
                                usedAt: orders.find(({ welcomeCouponDiscount }) => welcomeCouponDiscount)?.date,
                                node: <>
                                    <img src={welcomeCoupon.image} alt="" width={205} height={122} />
                                    <div>
                                        <h2>{welcomeCoupon.name}</h2>
                                        <p>{welcomeCoupon.amount.toLocaleString("ko-KR")}원 할인</p>
                                        <p>{usedWelcomeCoupon ? "사용 완료" : "사용 가능 · 결제 시 적용"}</p>
                                    </div>
                                </>,
                            });
                            coupons.push({
                                key: "first-shipping", used: orders.length > 0,
                                usedAt: orders.at(-1)?.date,
                                node: <>
                                    <img src={firstOrderShippingCoupon.image} alt="" width={205} height={122} />
                                    <div>
                                        <h2>{firstOrderShippingCoupon.name}</h2>
                                        <p>{shippingCouponStatus}</p>
                                    </div>
                                </>,
                            });
                        }
                        if (recurringFreeShipping) {
                            coupons.push({
                                key: "grade-shipping", used: false,
                                node: <div><h2>회원 등급 무료배송</h2><p>매 주문에 자동 적용</p></div>,
                            });
                        }
                        for (const coupon of commerce?.membership.coupons ?? []) {
                            coupons.push({
                                key: coupon.id, used: Boolean(coupon.usedAt), usedAt: coupon.usedAt,
                                node: <>
                                    <img src={membershipGrades[coupon.grade].coupon} alt="" width={205} height={122} />
                                    <div>
                                        <h2>{gradeCouponLabel(coupon)}</h2>
                                        <p>최대 {gradeRewards[coupon.grade].limit.toLocaleString("ko-KR")}원 할인</p>
                                        <p>{coupon.usedAt ? `사용 완료 · ${formatOrderDate(coupon.usedAt)}` : "사용 가능 · 결제 시 적용"}</p>
                                    </div>
                                </>,
                            });
                        }
                        const available = coupons.filter(({ used }) => !used);
                        // 사용 완료: 최근에 쓴 쿠폰이 위로
                        const done = coupons.filter(({ used }) => used).sort((a, b) => (b.usedAt ?? "").localeCompare(a.usedAt ?? ""));
                        return <>
                            <div className="mypage-coupons__group">
                                <h3 className="mypage-coupons__title">사용 가능 쿠폰 <span>{available.length}</span></h3>
                                {available.length > 0 ? <div className="mypage-coupons">
                                    {available.map(({ key, node }) => <div key={key} className="member-coupon">{node}</div>)}
                                </div> : <p className="mypage__sub">사용 가능한 쿠폰이 없습니다.</p>}
                            </div>
                            {done.length > 0 && <div className="mypage-coupons__group mypage-coupons__group--done">
                                <h3 className="mypage-coupons__title">사용 완료 <span>{done.length}</span></h3>
                                <div className="mypage-coupons">
                                    {done.map(({ key, node }) => <div key={key} className="member-coupon member-coupon--inactive">{node}</div>)}
                                </div>
                            </div>}
                        </>;
                    })()}
                </section>}
                {isWishlist && <Wishlist key={user.uid} products={hearts} />}

                {tab === "home" && !isWishlist && (
                    <>
                        <section className="mypage__section">
                            <SectionHead title="나의 쇼핑 현황" />
                            <StatsBoard orders={orders} likes={hearts.length} />
                        </section>

                        <section className="mypage__section mypage__section--recent">
                            <SectionHead title="최근 주문 내역" more={{ to: "/mypage?tab=orders", label: "전체 주문 보기" }} />
                            <OrderList orders={orders} limit={RECENT_ORDER_COUNT} />
                        </section>

                        <section className="mypage__section mypage__section--best">
                            <SectionHead title="함께 둘러볼 장비" more={{ to: "/search", label: "전체 제품 보기" }} />
                            <ProductGrid products={bestProducts} />
                        </section>
                    </>
                )}

                {tab === "orders" &&
                    (detailOrder ? (
                        <>
                            <OrderDetail order={detailOrder} />
                            {commerce?.requests.filter(({ orderId }) => orderId === detailOrder.id).map((request) => (
                                <Panel key={request.id} title={`${request.resolution === "exchange" ? "교환" : "반품"} 요청 · ${request.status}`}>
                                    <p>{request.reason}</p>
                                    {request.operatorNote && <p>{request.operatorNote}</p>}
                                </Panel>
                            ))}
                        </>
                    ) : (
                        <section className="mypage__section mypage__section--orders">
                            <SectionHead title="주문 내역" />
                            {orderParam && <p className="mypage__meta">주문을 찾을 수 없어요. 전체 주문 내역을 보여드려요.</p>}
                            <OrderList orders={orders} />
                        </section>
                    ))}

                {tab === "warranty" && (
                    <section className="mypage__section mypage__section--warranty">
                        <SectionHead title="등록 제품·보증" />
                        <button type="button" className="mypage__primary-btn mypage__register-btn" onClick={() => setModal({ type: "register" })}>
                            제품 등록
                        </button>
                        <div className="mypage__panels">
                            <Panel title={`등록 제품 ${registeredList.length}`}>
                                {registeredList.length > 0 ? (
                                    <ul className="mypage__registered-list">
                                        {registeredList.map((item) => (
                                            <RegisteredItem key={`${item.id}-${item.serial}`} item={item} />
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mypage__sub mypage__sub--lg">아직 등록된 제품이 없습니다.</p>
                                )}
                            </Panel>
                        </div>
                        {commerce?.requests.filter(({ type }) => type === "support").map((request) => (
                            <Panel key={request.id} title={`지원 요청 · ${request.status}`}>
                                <p>{request.product} · {request.reason}</p>
                                {request.operatorNote && <p>{request.operatorNote}</p>}
                            </Panel>
                        ))}
                        <InlineToast text={toast} onClose={() => setToast("")} />
                    </section>
                )}

                {tab === "account" && (
                    <section className="mypage__section">
                        {commerce?.operator && <Link className="mypage__line-btn" to="/operations">쇼핑몰 운영</Link>}
                        <AccountSettings section={section} onSection={(key) => setSearchParams({ tab: "account", section: key })} />
                    </section>
                )}
            </div>
        </div>

        {/* 팝업 */}
        {modal?.type === "tracking" && <TrackingModal order={modal.order} onClose={closeModal} />}
        {modal?.type === "return" && (
            <ReturnModal
                order={modal.order}
                addresses={user.addresses ?? []}
                onClose={closeModal}
                onSubmit={(reason, address, resolution) =>
                    addRequest(
                        { type: "return", orderId: modal.order.id, product: modal.order.items[0]?.title.split(" - ")[0] ?? "", reason, address, resolution },
                        { title: "반품·교환 신청을 접수했어요", text: "주문 상세에서 처리 상태를 확인할 수 있어요." },
                    )
                }
            />
        )}
        {modal?.type === "register" && (
            <RegisterModal initial={modal.item} productNames={registerProductNames} onClose={closeModal} onSave={(values) => saveRegistered(modal.item, values)} />
        )}
        {modal?.type === "support" && (
            <SupportModal
                product={modal.item.title.split(" - ")[0]}
                onClose={closeModal}
                onSubmit={(type, content) =>
                    addRequest(
                        { type: "support", product: modal.item.title.split(" - ")[0], reason: type, content },
                        { title: "지원 요청을 접수했어요", text: "등록 제품·보증에서 처리 상태를 확인할 수 있어요." },
                    )
                }
            />
        )}
        {modal?.type === "done" && (
            <ConfirmModal title={modal.title} text={modal.text} confirmLabel="확인" single onClose={closeModal} onConfirm={closeModal} />
        )}
        </ModalContext.Provider>
    );
};
