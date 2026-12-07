import { create } from "zustand";
import { persist } from "zustand/middleware";
import { doc, getDocFromServer, onSnapshot, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";
import type { CartItem, Product } from "../types/product";
import { hiddenOptionLabels, optionValueNames } from "../data/detailData";

interface CartState {
    items: CartItem[];
    accountId: string | null;
    guestItems: CartItem[];
    accountCarts: Record<string, CartItem[]>;
    migratedCarts: Record<string, boolean>;
    syncError: boolean;
    setAccount: (uid: string | null) => void;
    addItem: (product: Product, count?: number) => void;
    addCustomItem: (item: CartItem) => void;
    removeItem: (id: number) => void;
    updateCount: (id: number, count: number) => void;
    clearCart: () => void;
}

const optionText = (product: Product) => product.selectedOptions
    ?.filter(({ label, value }) => !hiddenOptionLabels.includes(label) && !hiddenOptionLabels.includes(value))
    .map(({ value }) => optionValueNames[value] ?? value).join(" · ") ?? "";

const storedItems = (items: CartItem[]): CartItem[] => items.map(
    ({ id, title, category, price, originalPrice, image, size, count, link, inventoryProductId, customShell }) => ({
        id, title, category, price, image, size: size ?? "", count,
        ...(originalPrice !== undefined ? { originalPrice } : {}),
        ...(link ? { link } : {}),
        ...(inventoryProductId !== undefined ? { inventoryProductId } : {}),
        ...(customShell !== undefined ? { customShell } : {}),
    }),
);

type Change = (items: CartItem[]) => CartItem[];
const add = (items: CartItem[], item: CartItem) => items.some(({ id }) => id === item.id)
    ? items.map((saved) => saved.id === item.id ? { ...saved, count: Math.min(saved.count + item.count, 99) } : saved)
    : [...items, { ...item, count: Math.min(item.count, 99) }];

interface CartSession {
    uid: string;
    stop?: () => void;
    confirmed: CartItem[];
    pending: Change[];
    queue: Promise<void>;
}
let session: CartSession | undefined;

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => {
            const update = (change: Change) => {
                const state = get();
                if (!state.accountId) {
                    set({ items: change(state.items) });
                    return;
                }
                const current = session;
                if (!current) return;
                current.pending.push(change);
                set({ items: change(state.items) });
                const ref = doc(db, "users", current.uid);
                current.queue = current.queue.then(async () => {
                    if (auth.currentUser?.uid !== current.uid) return;
                    try {
                        current.confirmed = await runTransaction(db, async (transaction) => {
                            const snapshot = await transaction.get(ref);
                            const next = storedItems(change(snapshot.get("cartItems") ?? current.confirmed));
                            transaction.set(ref, { cartItems: next }, { merge: true });
                            return next;
                        });
                        if (session === current) set({ syncError: false });
                    } catch {
                        if (session === current) set({ syncError: true });
                    } finally {
                        current.pending.shift();
                        if (session === current) {
                            set({ items: current.pending.reduce((items, fn) => fn(items), current.confirmed) });
                            if (!current.pending.length) {
                                const snapshot = await getDocFromServer(ref).catch(() => null);
                                if (snapshot && session === current && !current.pending.length) {
                                    current.confirmed = snapshot.get("cartItems") ?? [];
                                    set({ items: current.confirmed });
                                }
                            }
                        }
                    }
                });
            };

            return {
                items: [], accountId: null, accountCarts: {}, migratedCarts: {}, guestItems: [], syncError: false,

                setAccount: (uid) => {
                    if (uid === get().accountId) return;
                    session?.stop?.();
                    session = undefined;
                    const state = get();
                    if (!uid) {
                        set((value) => ({ accountId: null, items: value.guestItems, syncError: false,
                            accountCarts: value.accountId ? { ...value.accountCarts, [value.accountId]: storedItems(value.items) } : value.accountCarts }));
                        return;
                    }

                    const ref = doc(db, "users", uid);
                    const guests = state.accountId ? [] : state.items;
                    const saved = state.accountCarts[uid] ?? [];
                    const legacy = state.migratedCarts[uid] ? [] : saved;
                    const current: CartSession = { uid, confirmed: saved, pending: [], queue: Promise.resolve() };
                    session = current;
                    set({ accountId: uid, items: guests.reduce(add, saved), guestItems: guests, syncError: false });

                    current.queue = runTransaction(db, async (transaction) => {
                        const snapshot = await transaction.get(ref);
                        const cloud = snapshot.get("cartItems") as CartItem[] | undefined;
                        if (!guests.length && !legacy.length) return cloud ?? [];
                        const merged = new Map((cloud ?? []).map((item) => [item.id, item]));
                        for (const item of legacy) {
                            const serverItem = merged.get(item.id);
                            if (!serverItem || serverItem.count < item.count) merged.set(item.id, item);
                        }
                        const items = storedItems(guests.reduce(add, [...merged.values()]));
                        transaction.set(ref, { cartItems: items }, { merge: true });
                        return items;
                    }).then((items) => {
                        current.confirmed = items;
                        if (session !== current) return;
                        set((state) => ({ items: current.pending.reduce((cart, fn) => fn(cart), items),
                            guestItems: [], migratedCarts: { ...state.migratedCarts, [uid]: true } }));
                        current.stop = onSnapshot(ref, { includeMetadataChanges: true }, (snapshot) => {
                            if (session !== current || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites || current.pending.length) return;
                            current.confirmed = snapshot.get("cartItems") ?? [];
                            set({ items: current.confirmed, syncError: false });
                        }, () => { if (session === current) set({ syncError: true }); });
                    }).catch(() => { if (session === current) set({ syncError: true }); });
                },

                addItem: (product, count = 1) => update((items) => add(items, { ...product, size: optionText(product), count })),
                addCustomItem: (item) => update((items) => add(items, item)),
                removeItem: (id) => update((items) => items.filter((item) => item.id !== id)),
                updateCount: (id, count) => update((items) => items.map((item) =>
                    item.id === id ? { ...item, count: Math.max(1, Math.min(count, 99)) } : item)),
                clearCart: () => update(() => []),
            };
        },
        {
            name: "razer-cart",
            partialize: (state) => ({
                migratedCarts: state.migratedCarts,
                guestItems: state.accountId ? state.guestItems : storedItems(state.items),
                accountCarts: state.accountId
                    ? { ...state.accountCarts, [state.accountId]: storedItems(state.items) }
                    : state.accountCarts,
            }),
            merge: (persisted, current) => {
                const saved = persisted as Partial<CartState> | undefined;
                const guestItems = saved?.guestItems ?? [];
                return { ...current, guestItems, items: guestItems, accountCarts: saved?.accountCarts ?? {}, migratedCarts: saved?.migratedCarts ?? {} };
            },
        },
    ),
);
