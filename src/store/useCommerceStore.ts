import { create } from "zustand";
import { auth } from "../firebase/firebase";
import { commerceRequest } from "../firebase/commerceRequest";
import type { CommerceAccount, CommerceRequest, PlaceOrder } from "../data/commerceData";
import type { Order } from "../types/product";

interface CommerceState {
    account: CommerceAccount | null;
    load: () => Promise<void>;
    saveOrder: (input: PlaceOrder) => Promise<Order>;
    addRequest: (input: object) => Promise<void>;
    // 테스트 주문 구매 확정 (배송 중 → 배송 완료)
    confirmOrder: (orderId: number) => Promise<void>;
    clear: () => void;
}
let revision = 0;

export const useCommerceStore = create<CommerceState>((set, get) => ({
    account: null,
    load: async () => {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        const version = ++revision;
        const account = await commerceRequest<CommerceAccount>("account");
        if (auth.currentUser?.uid === uid && version === revision) set({ account });
    },
    saveOrder: async (input) => {
        const order = await commerceRequest<Order>("order", input);
        await get().load().catch(() => undefined);
        return order;
    },
    addRequest: async (input) => {
        await commerceRequest<CommerceRequest>("request", input);
        await get().load().catch(() => undefined);
    },
    confirmOrder: async (orderId) => {
        await commerceRequest<Order>("confirm-order", { orderId });
        await get().load().catch(() => undefined);
    },
    clear: () => {
        revision += 1;
        set({ account: null });
    },
}));

