import type { Order, CartItem } from "../types/product";
import type { SupportRequest } from "../types/auth";
import type { MembershipRewards } from "./membershipData";

export const requestStatuses = ["접수", "승인", "거절", "회수 중", "교환 완료", "반품 완료", "처리 완료"] as const;
export type RequestStatus = typeof requestStatuses[number];

export interface CommerceRequest extends SupportRequest {
    status: RequestStatus;
    updatedAt: string;
    operatorNote?: string;
}

export const requestTransitions = (type: SupportRequest["type"], status: RequestStatus): readonly RequestStatus[] => {
    if (status === "접수") return ["승인", "거절"];
    if (type === "support") return status === "승인" ? ["처리 완료"] : [];
    if (status === "승인") return ["회수 중"];
    if (status === "회수 중") return ["반품 완료", "교환 완료"];
    return [];
};

export interface CommerceAccount {
    orders: Order[];
    membership: MembershipRewards;
    requests: CommerceRequest[];
    operator: boolean;
}

export interface PlaceOrder {
    id: number;
    items: Pick<CartItem, "id" | "count" | "size" | "link" | "price" | "inventoryProductId" | "customShell">[];
    coupon: string;
    points?: number; // 사용할 적립금 (원)
    expectedTotal: number;
    fromCart?: boolean;
    receiver: NonNullable<Order["receiver"]>;
}

