export const welcomeCoupon = {
    amount: 5000,
    image: "/images/membership/welcome.svg",
};

export const firstOrderShippingCoupon = {
    image: "/images/membership/first-order-shipping.svg",
};

export const membershipGrades = {
    welcome: { label: "WELCOME" },
    silver: { label: "SILVER", badge: "/images/membership/badge-silver.svg", coupon: "/images/membership/coupon-silver.svg" },
    gold: { label: "GOLD", badge: "/images/membership/badge-gold.svg", coupon: "/images/membership/coupon-gold.svg" },
    vip: { label: "VIP", badge: "/images/membership/badge-vip.svg", coupon: "/images/membership/coupon-vip.svg" },
} as const;

export type MembershipGrade = keyof typeof membershipGrades;
export const couponBoxPath = "/mypage?tab=coupons";
