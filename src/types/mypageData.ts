import type { Order } from "./product";


// 마이페이지 탭 (/mypage?tab=…)
export const mypageTabs = [
    { key: "home", label: "마이페이지" },
    { key: "orders", label: "주문 내역" },
    { key: "warranty", label: "등록 제품·보증" },
    { key: "coupons", label: "쿠폰함" },
    { key: "account", label: "계정 관리" },
] as const;
export type MypageTab = (typeof mypageTabs)[number]["key"];

// 주문 상태 (Firestore 주문의 status 값)
export type OrderStatus = "배송 중" | "배송 완료" | "취소" | "반품";
export const isCancelStatus = (status: string) => status === "취소" || status === "반품";

// 테스트 주문 흐름: 주문 2일 뒤 "배송 중" → 배송 중 2일 뒤 "구매 확정" 버튼 → 눌러서 "배송 완료"
// (서버 server/commerce.ts confirmOrder 와 같은 기준)
const DAY = 24 * 60 * 60 * 1000;
export const TEST_SHIPPING_AFTER_DAYS = 2;
export const TEST_CONFIRM_AFTER_DAYS = 2;
export const TEST_ORDER_PLACED = "테스트 주문 완료";

const placedAt = (order: Order) => Date.parse(order.date);

// 테스트 주문의 임의 송장 (주문번호로 만들어 늘 같은 값 · 실제 배송 아님)
const testCarrier = "CJ대한통운";
const testTrackingNumber = (id: number) => {
    let seed = Math.abs(id) % 2147483647 || 1;
    let digits = "";
    while (digits.length < 12) {
        seed = (seed * 48271) % 2147483647;
        digits += String(seed % 10);
    }
    return digits;
};
const withTestTracking = (order: Order): Order => ({
    ...order,
    carrier: order.carrier ?? testCarrier,
    trackingNumber: order.trackingNumber ?? testTrackingNumber(order.id),
});

// 화면에 보여줄 주문 (테스트 주문은 날짜로 상태를 계산 · 배송 중부터 임의 송장 · 저장된 값은 그대로)
export const resolveOrderStatus = (order: Order, now = Date.now()): Order => {
    if (!order.test) return order;
    if (order.status === "배송 중" || order.status === "배송 완료") return withTestTracking(order);
    if (order.status !== TEST_ORDER_PLACED) return order;
    const placed = placedAt(order);
    if (Number.isNaN(placed) || now - placed < TEST_SHIPPING_AFTER_DAYS * DAY) return order;
    return withTestTracking({
        ...order,
        status: "배송 중",
        expectedAt: order.expectedAt ?? new Date(placed + (TEST_SHIPPING_AFTER_DAYS + TEST_CONFIRM_AFTER_DAYS) * DAY).toISOString(),
    });
};

// 구매 확정 가능한 때 (테스트 주문 · 배송 중) · 아니면 undefined
export const confirmAvailableAt = (order: Order) => {
    if (!order.test || order.status !== "배송 중") return undefined;
    const placed = placedAt(order);
    return Number.isNaN(placed) ? undefined : placed + (TEST_SHIPPING_AFTER_DAYS + TEST_CONFIRM_AFTER_DAYS) * DAY;
};

// 주문 내역 필터 탭
export const orderFilters = [
    { key: "all", label: "전체", match: () => true },
    { key: "shipping", label: "배송 중", match: (status: string) => status === "배송 중" },
    { key: "done", label: "배송 완료", match: (status: string) => status === "배송 완료" },
    { key: "cancel", label: "취소·반품", match: isCancelStatus },
] as const;
export type OrderFilter = (typeof orderFilters)[number]["key"];

// 주문 상태별 버튼 문구
export const orderActionLabel = (status: string) => {
    if (status === "배송 중") return "배송 조회";
    if (status === "배송 완료") return "반품 문의";
    return "주문 상세";
};

// 화면에 보이는 주문번호 (앞 10자리 - 나머지 · 예: 2425355443-554444)
export const formatOrderNumber = (id: number, test = false) => {
    if (test) return `TEST-${id}`;
    const text = String(id);
    return text.length > 10 ? `${text.slice(0, 10)}-${text.slice(10)}` : text;
};

// 날짜 표시 (2026-11-18 · 2026/11/18 → 2026.11.18)
export const formatOrderDate = (date: string) => date.slice(0, 10).replace(/[-/]/g, ".");

// 마이페이지 홈에 보여줄 최근 주문 수
export const RECENT_ORDER_COUNT = 2;

// ---------- 주문 상세 ----------
// 010-1234-5678 → 010-****-5678
export const maskPhone = (phone: string) => phone.replace(/^(\d{2,3})-?(\d{3,4})-?(\d{4})$/, "$1-****-$3");

// 서울특별시 강남구 테헤란로 123 → 서울특별시 강남구 · 상세 주소 마스킹
export const maskAddress = (address: string) => `${address.split(" ").slice(0, 2).join(" ")} · 상세 주소 마스킹`;

// 결제 수단 (Visa •••• 4242)
export const formatPayment = (payment?: { method: string; last4?: string }) =>
    payment ? [payment.method, payment.last4 && `•••• ${payment.last4}`].filter(Boolean).join(" ") : "결제 수단 확인 중";

// ---------- 등록 제품·보증 ----------
export const maskSerial = (serial: string) => `•••• ${serial.slice(-4)}`;

export const warrantyLabel = {
    pending: "구매 증빙 확인 필요",
    active: "보증 적용 중",
    expired: "보증 만료",
} as const;

export const warrantyText = (warranty: keyof typeof warrantyLabel, purchasedAt?: string, until?: string) => {
    const date = purchasedAt ? `구매일 ${formatOrderDate(purchasedAt)} · ` : "";
    if (warranty === "pending") return `${date}구매 증빙 확인 후 보증 적용 여부를 안내합니다.`;
    if (warranty === "active") return `${date}보증 기간 ${until ? `${formatOrderDate(until)}까지` : "확인 중"}`;
    return `${date}보증 기간이 끝났어요. 유상 수리는 지원 요청으로 문의해 주세요.`;
};

// Firebase 에러 → 안내 문구
export const authErrorText = (error: unknown) => {
    const code = (error as { code?: string })?.code ?? "";
    if (code.includes("invalid-credential") || code.includes("wrong-password")) return "현재 비밀번호가 맞지 않아요.";
    if (code.includes("requires-recent-login")) return "보안을 위해 로그아웃 후 다시 로그인한 뒤 시도해 주세요.";
    if (code.includes("email-already-in-use")) return "이미 사용 중인 이메일이에요.";
    if (code.includes("invalid-email")) return "이메일 형식이 올바르지 않아요.";
    if (code.includes("too-many-requests")) return "시도가 너무 많아요. 잠시 후 다시 시도해 주세요.";
    return "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
};

// 시리얼 · PIN 번호: 영문과 숫자만 (한글 · 특수문자 · 공백 제거, 대문자로)
export const toSerial = (value: string) => value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
export const serialOnlyText = "영문과 숫자만 입력할 수 있어요.";
