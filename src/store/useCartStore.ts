import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "../types/product";
import { hiddenOptionLabels, optionValueNames } from "../data/detailData";

interface CartState {
    items: CartItem[];
    accountId: string | null;
    guestItems: CartItem[];
    accountCarts: Record<string, CartItem[]>;
    setAccount: (uid: string | null) => void;
    addItem: (product: Product, count?: number) => void;
    addCustomItem: (item: CartItem) => void; // 커스텀 구성 (가격 · 옵션 · 링크를 직접 정해서)
    removeItem: (id: number) => void;
    updateCount: (id: number, count: number) => void;
    removeOrderedItems: (uid: string, ordered: Pick<CartItem, "id" | "count">[]) => void;
    clearCart: () => void;
}

// 선택한 옵션을 한 줄로 (예: "블랙 · DeathAdder V4 Pro")
const optionText = (product: Product) => product.selectedOptions
    ?.filter(({ label, value }) => !hiddenOptionLabels.includes(label) && !hiddenOptionLabels.includes(value))
    .map(({ value }) => optionValueNames[value] ?? value).join(" · ") ?? "";
const storedItems = (items: CartItem[]): CartItem[] => items.map(
    ({ id, title, category, price, originalPrice, image, size, count, link }) => ({
        id, title, category, price, originalPrice, image, size, count, link,
    }),
);

// 장바구니 (새로고침해도 유지되도록 브라우저에 저장)
// 옵션이 다르면 상품 id 가 달라서 id 로 구분
export const useCartStore = create<CartState>()(
    persist(
        (set) => ({
            items: [],
            accountId: null,
            accountCarts: {},
            guestItems: [],

            setAccount: (uid) => set((state) => {
                if (uid === state.accountId) return state;
                const accountCarts = state.accountId
                    ? { ...state.accountCarts, [state.accountId]: storedItems(state.items) }
                    : state.accountCarts;
                if (!uid) return { accountId: null, accountCarts, items: state.guestItems };
                const merged = new Map((accountCarts[uid] ?? []).map((item) => [item.id, item]));
                if (!state.accountId) {
                    for (const item of state.items) {
                        const previous = merged.get(item.id);
                        merged.set(item.id, { ...item, count: Math.min((previous?.count ?? 0) + item.count, 99) });
                    }
                }
                return { accountId: uid, accountCarts, items: [...merged.values()], guestItems: [] };
            }),

            addItem: (product, count = 1) =>
                set((state) => {
                    const found = state.items.find((item) => item.id === product.id);
                    if (found) {
                        return {
                            items: state.items.map((item) =>
                                item.id === product.id ? { ...item, count: Math.min(item.count + count, 99) } : item,
                            ),
                        };
                    }
                    return { items: [...state.items, { ...product, size: optionText(product), count }] };
                }),

            addCustomItem: (item) =>
                set((state) => {
                    const found = state.items.find((entry) => entry.id === item.id);
                    if (found) {
                        return {
                            items: state.items.map((entry) =>
                                entry.id === item.id ? { ...entry, count: Math.min(entry.count + item.count, 99) } : entry,
                            ),
                        };
                    }
                    return { items: [...state.items, item] };
                }),

            removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),

            updateCount: (id, count) =>
                set((state) => ({
                    items: state.items.map((item) => (item.id === id ? { ...item, count: Math.max(1, Math.min(count, 99)) } : item)),
                })),

            removeOrderedItems: (uid, ordered) => set((state) => {
                if (state.accountId !== uid) return state;
                const counts = new Map(ordered.map(({ id, count }) => [id, count]));
                return { items: state.items.flatMap((item) => {
                    const count = item.count - (counts.get(item.id) ?? 0);
                    return count > 0 ? [{ ...item, count }] : [];
                }) };
            }),
            clearCart: () => set({ items: [] }),
        }),
        {
            name: "razer-cart",
            // 상품 상세 데이터 전체가 아니라 필요한 값만 저장
            partialize: (state) => ({
                guestItems: state.accountId ? state.guestItems : storedItems(state.items),
                accountCarts: state.accountId
                    ? { ...state.accountCarts, [state.accountId]: storedItems(state.items) }
                    : state.accountCarts,
            }),
            merge: (persisted, current) => {
                const saved = persisted as Partial<CartState> | undefined;
                const guestItems = saved?.guestItems ?? [];
                return { ...current, guestItems, items: guestItems, accountCarts: saved?.accountCarts ?? {} };
            },
        },
    ),
);
