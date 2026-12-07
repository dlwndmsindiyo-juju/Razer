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
export type RewardGrade = Exclude<MembershipGrade, "welcome">;
export const gradeRewards = {
    silver: { rate: 5, limit: 10000 },
    gold: { rate: 10, limit: 20000 },
    vip: { rate: 15, limit: 50000 },
} as const;

export interface GradeCoupon {
    id: string;
    grade: RewardGrade;
    usedAt?: string;
}

export interface MembershipRewards {
    grade: MembershipGrade;
    spend: number;
    points: number;
    coupons: GradeCoupon[];
}

export function gradeForSpend(spend: number): MembershipGrade {
    if (spend >= 600000) return "vip";
    if (spend >= 200000) return "gold";
    return spend > 0 ? "silver" : "welcome";
}

export function gradeCouponDiscount(price: number, grade: RewardGrade) {
    const { rate, limit } = gradeRewards[grade];
    return Math.min(limit, Math.floor(price * rate / 100));
}

export function gradeCouponLabel(coupon: GradeCoupon) {
    return `${membershipGrades[coupon.grade].label} ${gradeRewards[coupon.grade].rate}% 할인 쿠폰 (${coupon.id.split("-").at(-1)}번)`;
}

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
