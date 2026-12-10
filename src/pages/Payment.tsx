import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/useCartStore";
import { useAuthStore } from "../store/useAuthStore";
import { useProductStore } from "../store/useProductStore";
import { useCommerceStore } from "../store/useCommerceStore";
import { formatOrderNumber } from "../types/mypageData";
import { firstOrderShippingCoupon, getFreeShippingBenefit, gradeCouponDiscount, gradeCouponLabel, welcomeCoupon } from "../data/membershipData";
import { getProductById } from "../data/productData";
import { getShippingAmounts, subtotal } from "../data/checkoutData";
import type { Address } from "../types/auth";
import type { CartItem } from "../types/product";
import { AddressModal, Dropdown, OrderInfoModal, type OrderBuyer } from "../components/mypage/MypageModals";
import { CommerceRequestError, type CommerceErrorDetail } from "../firebase/commerceRequest";

const memoOptions = ["문 앞에 놓아주세요", "경비실에 맡겨주세요", "배송 전 연락해 주세요", "부재 시 연락해 주세요"];
const DIRECT = "직접 입력";
const ADD_ADDRESS = "+ 배송지 추가";
const NO_COUPON = "쿠폰 사용 안 함";
const addressLabel = (item: { name: string; address: string }) => `${item.name} · ${item.address}`;
// 저장된 주소 "(03706) 도로명 주소, 상세 주소" → 시안처럼 도로명 / 상세 / (우편번호) 세 줄
const addressLines = (address: string) => {
    const [base, ...rest] = address.split(", ");
    const zip = base.match(/^\((\d{5})\)\s*/);
    return [zip ? base.slice(zip[0].length) : base, rest.join(", "), zip ? `(${zip[1]})` : ""].filter(Boolean);
};

const orderErrorMessages: Readonly<Record<string, string>> = {
    "login-required": "로그인 세션이 만료됐어요. 다시 로그인한 뒤 주문해 주세요.",
    "invalid-address": "배송지의 받는 분 이름, 연락처(10자리 이상), 주소를 확인해 주세요.",
    "invalid-items": "주문 상품의 정보나 수량이 올바르지 않아요. 장바구니에서 상품을 다시 선택해 주세요.",
    "invalid-order": "주문 번호 또는 금액 정보가 올바르지 않아요. 주문 화면을 새로고침해 주세요.",
    "invalid-request": "주문 요청 형식이 올바르지 않아요. 주문 화면을 새로고침해 주세요.",
    "request-too-large": "한 번에 주문할 수 있는 크기를 넘었어요. 상품을 나눠 주문해 주세요.",
    "cart-changed": "다른 기기나 창에서 장바구니가 바뀌었어요. 장바구니에서 다시 주문해 주세요.",
    "price-changed": "상품 가격이나 배송비가 바뀌어 결제 금액이 달라졌어요. 변경된 금액을 확인하고 다시 주문해 주세요.",
    "grade-coupon-unavailable": "선택한 등급 쿠폰을 이미 사용했거나 쓸 수 없어요. 쿠폰을 다시 선택해 주세요.",
    "welcome-coupon-unavailable": "WELCOME 쿠폰을 이미 사용했어요. 변경된 결제 금액을 확인해 주세요.",
    "shipping-coupon-unavailable": "첫 주문 무료배송 혜택을 적용할 수 없어요. 변경된 결제 금액을 확인해 주세요.",
    "points-unavailable": "사용할 적립금이 보유 적립금이나 결제 금액보다 많아요. 적립금을 다시 입력해 주세요.",
    "commerce-not-configured": "주문 서버 설정(관리자 키)이 준비되지 않아 주문을 저장할 수 없어요. 관리자에게 문의해 주세요.",
    "commerce-timeout": "주문 서버 응답이 15초 넘게 없어요. 잠시 후 같은 화면에서 다시 시도해 주세요. (중복 주문은 되지 않아요)",
    "commerce-network": "주문 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.",
    "commerce-invalid-response": "주문 서버의 응답을 해석하지 못했어요. 잠시 후 다시 시도해 주세요.",
    "commerce-unavailable": "주문 서버 내부 오류로 주문을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
};

// 오류 코드 + 서버가 알려준 원인(상품명 · 남은 수량) → 화면 문구
const orderErrorText = (code: string, detail?: CommerceErrorDetail, status?: number) => {
    const item = detail?.title ? `‘${detail.title}’` : "주문 상품 중 일부";
    if (code === "out-of-stock") {
        return detail?.remaining ? `${item} 재고가 부족해요. (남은 수량 ${detail.remaining}개 · 주문 수량 ${detail.requested ?? "-"}개) 수량을 줄여 다시 주문해 주세요.`
            : `${item} 상품이 품절됐어요. 장바구니에서 해당 상품을 빼고 다시 주문해 주세요.`;
    }
    if (code === "stock-not-configured") return `${item} 상품의 판매 수량(재고)이 아직 등록되지 않아 주문할 수 없어요.`;
    if (Object.hasOwn(orderErrorMessages, code)) {
        const text = orderErrorMessages[code];
        return code === "commerce-unavailable" && status ? `${text} (서버 응답 ${status})` : text;
    }
    return `주문을 처리하지 못했어요. 문제가 계속되면 고객지원에 아래 코드를 알려 주세요. (오류 코드: ${code || status || "unknown"})`;
};

const won = (value: number) => value.toLocaleString("ko-KR") + " 원";
const digits = (value: string) => value.replace(/\D/g, "");
const formatPhone = (value: string) => {
    const number = digits(value);
    return number.length === 11 ? `${number.slice(0, 3)} - ${number.slice(3, 7)} - ${number.slice(7)}` : value;
};
// 사양: 선택한 옵션 (없으면 상품 요약)
const itemSpec = (item: CartItem) => item.size || "";

export function Payment() {
    const { search, state } = useLocation();
    const params = new URLSearchParams(search);
    const navigate = useNavigate();
    const items = useCartStore((store) => store.items);
    const user = useAuthStore((store) => store.user);
    const onUpdateProfile = useAuthStore((store) => store.onUpdateProfile);
    const cartLines = params.getAll("item");
    const quantities = new Map(cartLines.map((line) => {
        const [id, count] = line.split(":");
        return [Number(id), Number(count)] as const;
    }));
    const ids: unknown = cartLines.length ? [...quantities.keys()] : state?.ids;
    const direct = params.has("product")
        ? { id: Number(params.get("product")), quantity: Number(params.get("quantity")) }
        : state?.directPurchase;
    const directProduct = typeof direct?.id === "number" ? getProductById(direct.id) : undefined;
    const directCount = direct?.quantity;
    const selected: CartItem[] = direct != null
        ? (directProduct && directProduct.price != null && !directProduct.soldOut && directProduct.stockStatus !== "outOfStock"
            && Number.isInteger(directCount) && directCount >= 1 && directCount <= 99
            ? [{ ...directProduct, count: directCount, size: directProduct.selectedOptions?.map(({ value }) => value).join(" · ") ?? "" }] : [])
        : items.flatMap((item) => {
            if (Array.isArray(ids) && !ids.includes(item.id)) return [];
            const count = cartLines.length ? quantities.get(item.id) : item.count;
            if (count === undefined || !Number.isInteger(count) || count < 1 || count > item.count || count > 99) return [];
            // 커스텀 구성은 카탈로그 SKU와 별도이며 테스트 주문에서만 사용한다.
            if (item.link) return item.price == null ? [] : [{ ...item, count }];
            const product = getProductById(item.id);
            if (!product || product.price == null || product.soldOut || product.stockStatus === "outOfStock") return [];
            return [{ ...item, price: product.price, count }];
        });
    const requestedItemsMissing = !direct && Array.isArray(ids) && (selected.length !== ids.length || cartLines.length > quantities.size);

    // 주문자 ("주문자 정보 입력" 팝업에서 입력 → 바로 적용 · 아이디(닉네임)는 쓰지 않음)
    const [buyerInput, setBuyer] = useState<OrderBuyer>();
    const [orderOpen, setOrderOpen] = useState(false);

    // 배송지 (기본 배송지 · 없으면 "배송지 추가" → 받는 사람 · 연락처 · 주소 입력 팝업)
    const addresses = user?.addresses ?? [];
    const [addressId, setAddressId] = useState("");
    const [editAddress, setEditAddress] = useState(false);
    const [addressOpen, setAddressOpen] = useState(false);
    const [memo, setMemo] = useState("");
    const [memoText, setMemoText] = useState("");

    const [agreed, setAgreed] = useState(false);
    const [selectedCoupon, setSelectedCoupon] = useState(NO_COUPON);
    const [pointsInput, setPointsInput] = useState(""); // 사용할 적립금 (숫자만)
    const [couponUnavailable, setCouponUnavailable] = useState(false);
    const [shippingCouponUnavailable, setShippingCouponUnavailable] = useState(false);
    const legacyOrders = useProductStore((store) => store.orderList);
    const commerce = useCommerceStore((store) => store.account);
    const orders = commerce?.orders ?? legacyOrders;
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);
    const attemptId = useRef<number>(null);

    // 선물처럼 이번 주문에만 쓰는 배송지 (계정에 저장하지 않음)
    const [onceAddress, setOnceAddress] = useState<Address>();
    // 배송지 목록: 기본 배송지 맨 위 → 그 밑에 나머지 (새로 추가한 배송지는 아래로)
    const savedChoices = [...addresses].sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault));
    const choices = onceAddress ? [...savedChoices, onceAddress] : savedChoices;
    const defaultAddress = addresses.find((item) => item.isDefault) ?? addresses[0];
    const address = choices.find((item) => item.id === addressId) ?? defaultAddress;
    // 주문자는 받는 분과 별개: 마이페이지/지난 주문에서 저장한 주문자 → 기본 배송지 → 계정 연락처 순서로 채움
    const buyer = buyerInput ?? {
        name: user?.orderer?.name ?? defaultAddress?.name ?? "",
        phone: digits(user?.orderer?.phone ?? defaultAddress?.phone ?? user?.phone ?? ""),
    };
    const buyerValid = !!buyer.name.trim() && digits(buyer.phone).length >= 10;

    // 주문자 정보 입력 팝업 → 주문자 바로 적용 · 주소를 넣었으면 배송지도 추가 · 선택
    const applyOrderInfo = async (next: OrderBuyer, newAddress?: Address) => {
        setBuyer(next);
        // 다음 주문부터 자동으로 채우도록 계정에 저장
        if (user && (user.orderer?.name !== next.name || user.orderer?.phone !== next.phone)) await onUpdateProfile({ orderer: next });
        if (newAddress) await saveAddress(newAddress, true);
        setOrderOpen(false);
    };

    // 배송지 추가: keep 이면 계정(마이페이지 배송지)에 저장 · 아니면 이번 주문에만 사용 (선물)
    const saveAddress = async (next: Address, keep: boolean) => {
        if (!user) return;
        if (!keep) {
            setOnceAddress(next);
            setAddressId(next.id);
            setEditAddress(false);
            setAddressOpen(false);
            return;
        }
        const base = user.addresses ?? [];
        const isDefault = !!next.isDefault || base.length === 0;
        await onUpdateProfile({ addresses: [...base.map((item) => (isDefault ? { ...item, isDefault: false } : item)), { ...next, isDefault }] });
        setAddressId(next.id);
        setEditAddress(false);
        setAddressOpen(false);
    };

    const price = subtotal(selected);
    const shippingBenefit = getFreeShippingBenefit(user && { ...user, membershipGrade: commerce?.membership.grade ?? user.membershipGrade }, orders.length);
    const recurringFreeShipping = shippingBenefit === "membership";
    const canUseShippingCoupon = shippingBenefit === "first-order" && !shippingCouponUnavailable;
    const { standard: standardShipping, discount: shippingDiscount, charged: shipping } =
        getShippingAmounts(price, recurringFreeShipping || canUseShippingCoupon);
    const canUseCoupon = Boolean(user?.welcomeCouponIssuedAt) && !couponUnavailable
        && !orders.some(({ welcomeCouponDiscount }) => welcomeCouponDiscount);
    const gradeCoupons = commerce?.membership.coupons.filter((coupon) => !coupon.usedAt) ?? [];
    const gradeCoupon = gradeCoupons.find((coupon) => gradeCouponLabel(coupon) === selectedCoupon);
    const useWelcome = canUseCoupon && selectedCoupon === welcomeCoupon.name;
    const couponDiscount = useWelcome ? Math.min(price, welcomeCoupon.amount)
        : gradeCoupon ? gradeCouponDiscount(price, gradeCoupon.grade) : 0;
    const couponOptions = [
        NO_COUPON,
        ...(canUseCoupon ? [welcomeCoupon.name] : []),
        ...gradeCoupons.map(gradeCouponLabel),
    ];
    // 적립금: 보유한 만큼 · 결제 금액(상품 + 배송비 - 쿠폰)을 넘지 않게
    const pointsBalance = commerce?.membership.points ?? 0;
    const pointsLimit = Math.max(0, Math.min(pointsBalance, price + shipping - couponDiscount));
    const pointsUsed = Math.min(Number(pointsInput) || 0, pointsLimit);
    const total = price + shipping - couponDiscount - pointsUsed;
    const pointsToEarn = Math.floor(Math.max(0, price - couponDiscount - pointsUsed) / 100);

    if (!selected.length || requestedItemsMissing) return <section className="design-page design-empty pay-page">
        <h1 className="pay-page__title">주문</h1>
        <p className="pay-page__empty">{requestedItemsMissing ? "선택한 상품 중 구매할 수 없는 상품이 있어요. 장바구니에서 다시 확인해 주세요." : "선택한 주문 상품이 없습니다."}</p>
        <Link className="btn btn--primary" to="/cart">장바구니로 돌아가기</Link>
    </section>;

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (submitting.current || !user) return;
        setError("");
        if (!buyer.name.trim()) return setError("주문자 실명을 입력해 주세요. (주문자 정보 → 수정)");
        if (digits(buyer.phone).length < 10) return setError("주문자 연락처를 10자리 이상 정확히 입력해 주세요.");
        if (!address) return setError("배송지가 없어요. 배송 정보의 ‘배송지 추가’로 받는 분과 주소를 입력해 주세요.");
        if (!address.name.trim() || digits(address.phone).length < 10 || !address.address.trim()) {
            return setError(orderErrorMessages["invalid-address"]);
        }
        if (!agreed) return setError("주문 진행에 동의해 주세요.");
        submitting.current = true;
        setSaving(true);
        const id = attemptId.current ??= Date.now() * 1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 1000;

        try {
            await useCommerceStore.getState().saveOrder({
                id,
                items: selected.map(({ id, count, size, link, price, inventoryProductId, customShell }) => ({
                    id, count, size, link, price, inventoryProductId, customShell,
                })),
                coupon: useWelcome ? "welcome" : gradeCoupon?.id ?? "",
                points: pointsUsed,
                expectedTotal: total,
                fromCart: !direct,
                receiver: { name: address.name, phone: address.phone, address: address.address, memo: memo === DIRECT ? memoText.trim() : memo },
            });
            navigate("/checkout/complete", { replace: true, state: { previewNumber: formatOrderNumber(id, true), orderId: id } });
        } catch (error) {
            const code = error instanceof Error ? error.message : "";
            const detail = error instanceof CommerceRequestError ? error.detail : undefined;
            const status = error instanceof CommerceRequestError ? error.status : undefined;
            if (code === "price-changed" || code === "grade-coupon-unavailable") {
                await useCommerceStore.getState().load().catch(() => undefined);
                setSelectedCoupon(NO_COUPON);
            } else if (code === "welcome-coupon-unavailable") {
                setCouponUnavailable(true);
                setSelectedCoupon(NO_COUPON);
            } else if (code === "shipping-coupon-unavailable") {
                setShippingCouponUnavailable(true);
            } else if (code === "points-unavailable") {
                await useCommerceStore.getState().load().catch(() => undefined);
                setPointsInput("");
            }
            if (!(error instanceof Error)) console.error("주문 실패", error);
            setError(orderErrorText(code, detail, status));
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    };

    return <div className="design-page pay-page">
        <h1 className="pay-page__title">주문</h1>
        <p role="status">테스트 주문입니다. 실제 결제와 배송은 진행되지 않습니다.</p>
        <Link className="pay-page__help" to="/info/service/faq">결제 도움말</Link>
        <form className="pay" onSubmit={submit} noValidate>
            {/* 왼쪽: 한 박스 안에 구역을 선으로 나눔 */}
            <div className="pay__main pay-panel">
                {/* 주문 상품 정보 */}
                <section className="pay-section">
                    <h2 className="pay-panel__title">주문 상품 정보</h2>
                    <ul className="pay-items">
                        {selected.map((item) => {
                            const product = getProductById(item.id);
                            const spec = itemSpec(item);
                            return <li className="pay-item" key={item.id}>
                                <Link className="pay-item__image" to={item.link ?? `/products/${item.category}/${item.id}`}>
                                    <img src={item.image} alt="" />
                                </Link>
                                <div className="pay-item__info">
                                    <h3 className="pay-item__title">
                                        <Link to={item.link ?? `/products/${item.category}/${item.id}`}>{item.title}</Link>
                                    </h3>
                                    {product?.summary && <p className="pay-item__summary">{product.summary}</p>}
                                    <strong className="pay-item__price">
                                        {won((item.price ?? 0) * item.count)}
                                        {item.count > 1 && <small> ({item.count}개)</small>}
                                    </strong>
                                    {spec && <>
                                        <p className="pay-item__label">사양</p>
                                        <p className="pay-item__spec">{spec}</p>
                                    </>}
                                </div>
                            </li>;
                        })}
                    </ul>
                </section>

                {/* 주문자 정보: 이름 · 연락처 · 이메일을 한 줄씩 (라벨 | 값) · 오른쪽 위 입력 버튼 → 팝업 */}
                <section className="pay-section">
                    <div className="pay-panel__head">
                        <h2 className="pay-panel__title">주문자 정보</h2>
                        <button type="button" className={`pay-edit${buyerValid ? "" : " pay-edit--mobile-only"}`} onClick={() => setOrderOpen(true)}>수정</button>
                    </div>
                    {/* 실명 · 연락처가 다 있으면 보기 · 없으면 입력 버튼만 크게 */}
                    {buyerValid ? <ul className="pay-rows">
                        <li><span>이름</span><b>{buyer.name}</b></li>
                        <li><span>연락처</span><b>{formatPhone(buyer.phone)}</b></li>
                    </ul> : <button type="button" className="pay-empty-btn" onClick={() => setOrderOpen(true)}>
                        <img src="/icons/ui/plus.svg" alt="" aria-hidden="true" />
                        주문자 정보 입력
                        <small>실명 · 연락처 · 배송지를 입력해 주세요.</small>
                    </button>}
                </section>

                {/* 배송 정보 · 배송 메모 */}
                <section className="pay-section">
                    <div className="pay-panel__head">
                        <h2 className="pay-panel__title">배송 정보</h2>
                        <div className="pay-panel__actions">
                            {choices.length > 1 && <button type="button" className="pay-edit" onClick={() => setEditAddress(!editAddress)}>{editAddress ? "취소" : "변경"}</button>}
                            {/* 선물 등 다른 곳으로 보낼 때: 새 배송지 (저장 여부 선택) */}
                            <button type="button" className="pay-edit" onClick={() => setAddressOpen(true)}>배송지 추가</button>
                        </div>
                    </div>
                    {/* 변경: 마이페이지에 저장한 배송지 + 이번 주문 배송지 중 고르기 · 맨 아래 "+ 배송지 추가" */}
                    {address && editAddress && <div className="pay-dropdown pay-address-select">
                        <Dropdown label="배송지 선택" value={addressLabel(address)} options={[...choices.map(addressLabel), ADD_ADDRESS]}
                            onChange={(label) => {
                                if (label === ADD_ADDRESS) return setAddressOpen(true);
                                setAddressId(choices.find((item) => addressLabel(item) === label)?.id ?? addressId);
                                setEditAddress(false);
                            }} />
                    </div>}
                    {address ? <ul className="pay-rows">
                        <li><span>받는 분</span><b>{address.name}{address.id === onceAddress?.id && <small className="pay-rows__note"> (이번 주문에만 사용)</small>}</b></li>
                        <li><span>연락처</span><b>{formatPhone(address.phone)}</b></li>
                        <li><span>주소</span><b>{addressLines(address.address).join(" ")}</b></li>
                    </ul> : <p className="pay-info__empty">등록된 배송지가 없습니다. ‘배송지 추가’로 받는 분과 주소를 입력해 주세요.</p>}

                    <h3 className="pay-panel__subtitle">배송 메모</h3>
                    <div className="pay-dropdown pay-dropdown--filled">
                        <Dropdown label="배송 메모" value={memo} placeholder="배송메모를 선택해 주세요." options={[...memoOptions, DIRECT]} onChange={setMemo} />
                    </div>
                    {memo === DIRECT && <input className="pay-input pay-memo-text" placeholder="배송 메모를 입력해 주세요 (50자 이내)" maxLength={50}
                        value={memoText} onChange={(event) => setMemoText(event.target.value)} />}
                </section>

                {(canUseCoupon || gradeCoupons.length > 0 || canUseShippingCoupon || recurringFreeShipping) && <section className="pay-section">
                    <h2 className="pay-panel__title">쿠폰</h2>
                    {(canUseCoupon || gradeCoupons.length > 0) && <div className="pay-dropdown pay-dropdown--filled">
                        <Dropdown label="사용할 쿠폰" options={couponOptions} disabled={saving}
                            value={couponOptions.includes(selectedCoupon) ? selectedCoupon : NO_COUPON}
                            onChange={setSelectedCoupon} />
                    </div>}
                    {canUseShippingCoupon && <p className="pay-coupon-note">
                        {shippingDiscount > 0
                            ? `${firstOrderShippingCoupon.name}이 자동 적용되었습니다.`
                            : "첫 구매 무료배송 쿠폰은 배송비가 있는 첫 주문에 자동 적용됩니다. 이 주문은 기본 무료배송 대상입니다."}
                    </p>}
                    {recurringFreeShipping && <p className="pay-coupon-note">회원 등급 무료배송 혜택이 매 주문에 자동 적용됩니다.</p>}
                </section>}

                {/* 적립금: 보유 적립금 안에서 원하는 만큼 · 전액 사용 */}
                <section className="pay-section pay-points">
                    <h2 className="pay-panel__title">적립금</h2>
                    <div className="pay-points__row">
                        <label className="pay-points__field">
                            <input type="text" inputMode="numeric" aria-label="사용할 적립금" placeholder="0"
                                disabled={saving || pointsBalance === 0}
                                value={pointsInput ? Number(pointsInput).toLocaleString("ko-KR") : ""}
                                onChange={(event) => {
                                    const value = Math.min(Number(digits(event.target.value)) || 0, pointsLimit);
                                    setPointsInput(value > 0 ? String(value) : "");
                                }} />
                            <span>원</span>
                        </label>
                        <button type="button" className="pay-points__all" disabled={saving || pointsLimit === 0}
                            onClick={() => setPointsInput(pointsUsed === pointsLimit && pointsUsed > 0 ? "" : String(pointsLimit))}>
                            {pointsUsed > 0 && pointsUsed === pointsLimit ? "사용 취소" : "전액 사용"}
                        </button>
                    </div>
                    <p className="pay-coupon-note">
                        보유 적립금 {pointsBalance.toLocaleString("ko-KR")}원{pointsUsed > 0 && ` · 사용 후 ${(pointsBalance - pointsUsed).toLocaleString("ko-KR")}원`}
                    </p>
                </section>
            </div>

            <div className="pay__side">
                {/* 주문 금액 */}
                <section className="pay-panel">
                    <h2 className="pay-panel__title">최종 결제금액</h2>
                    <ul className="pay-total">
                        <li><span>상품 가격</span><b>{won(price)}</b></li>
                        <li><span>쿠폰 할인</span><b>{couponDiscount > 0 ? "−" : ""}{won(couponDiscount)}</b></li>
                        {pointsUsed > 0 && <li><span>적립금 사용</span><b>−{won(pointsUsed)}</b></li>}
                        <li><span>배송비</span><b>{standardShipping > 0 ? "+" : ""}{won(standardShipping)}</b></li>
                        {shippingDiscount > 0 && <li>
                            <span>{recurringFreeShipping ? "회원 등급 무료배송" : "첫 구매 무료배송"}</span>
                            <b>−{won(shippingDiscount)}</b>
                        </li>}
                    </ul>
                    <p className="pay-total__sum"><span>총 주문 금액</span><strong>{won(total)}</strong></p>
                    <p className="pay-coupon-note">주문 후 {won(pointsToEarn)} 적립 예정</p>
                </section>

                {/* 동의 · 결제하기 */}
                <div className="pay-agree">
                    <label className="pay-check">
                        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
                        <span>전체동의</span>
                    </label>
                    <label className="pay-check">
                        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
                        <span>주문 진행에 동의</span>
                    </label>
                </div>
                {error && <p className="pay-error" role="alert">{error}</p>}
                <button type="submit" className="pay-submit" disabled={saving}>{saving ? "처리 중…" : `${won(total).replace(" 원", "원")} 주문하기`}</button>
            </div>
        </form>
        {addressOpen && <AddressModal allowOnce onClose={() => setAddressOpen(false)} onSave={saveAddress} />}
        {orderOpen && <OrderInfoModal initial={buyer} needAddress={!address} canSaveAddress={!!user}
            onClose={() => setOrderOpen(false)} onSave={applyOrderInfo} />}
    </div>;
}
