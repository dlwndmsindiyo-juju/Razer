// 계정 관리 메뉴 (/mypage?tab=account&section=…)
export const accountSections = [
    { key: "basic", label: "기본 정보 설정", icon: "user" },
    { key: "profile", label: "프로필 설정", icon: "user" },
    { key: "security", label: "계정 및 보안", icon: "shield-check" },
    { key: "address", label: "배송지·결제 관리", icon: "credit-card" },
    { key: "notify", label: "알림 설정", icon: "bell" },
] as const;
export type AccountSection = (typeof accountSections)[number]["key"];
