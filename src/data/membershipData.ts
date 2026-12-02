export const welcomeCoupon = {
    name: "WELCOME 쿠폰",
    amount: 5000,
    image: "/images/membership/welcome.svg",
};

export const firstOrderShippingCoupon = {
    name: "첫 주문 무료배송 쿠폰",
    image: "/images/membership/first-order-shipping.svg",
};

export const membershipGrades = {
    welcome: { label: "WELCOME" },
    silver: { label: "SILVER", badge: "/images/membership/badge-silver.svg", coupon: "/images/membership/coupon-silver.svg" },
    gold: { label: "GOLD", badge: "/images/membership/badge-gold.svg", coupon: "/images/membership/coupon-gold.svg" },
    vip: { label: "VIP", badge: "/images/membership/badge-vip.svg", coupon: "/images/membership/coupon-vip.svg" },
} as const;

export type MembershipGrade = keyof typeof membershipGrades;

export function getFreeShippingBenefit(
    member: { membershipGrade?: MembershipGrade; welcomeCouponIssuedAt?: string } | null,
    orderCount: number,
) {
    const grade = member?.membershipGrade;
    if (grade === "silver" || grade === "gold" || grade === "vip") return "membership";
    if (member?.welcomeCouponIssuedAt && orderCount === 0) return "first-order";
    return null;
}

export const couponBoxPath = "/mypage?tab=coupons#coupon-box";
