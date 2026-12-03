import { create } from "zustand";
import { doc, getDoc, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";
import { productData } from "../data/productData";
import type { Order, Product, ProductState, RegisteredProduct } from "../types/product";

let heartsRevision = 0;
let ordersRevision = 0;
let pendingHeartWrite = Promise.resolve();

const updateHearts = (update: (saved: Product[]) => Product[], apply: (hearts: Product[]) => void) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return Promise.reject(new Error("로그인이 필요합니다."));
    const change = pendingHeartWrite.then(async () => {
        if (auth.currentUser?.uid !== uid) throw new Error("로그인이 필요합니다.");
        const userRef = doc(db, "users", uid);
        const hearts = await runTransaction(db, async (transaction) => {
            const snapshot = await transaction.get(userRef);
            const next = update(snapshot.data()?.likes ?? []);
            transaction.set(userRef, { likes: next }, { merge: true });
            return next;
        });
        if (auth.currentUser?.uid !== uid) throw new Error("로그인 계정이 변경되었습니다.");
        heartsRevision += 1;
        apply(hearts);
    });
    pendingHeartWrite = change.catch(() => {});
    return change;
};

export const useProductStore = create<ProductState>((set) => ({
    // 홈과 상품 목록에서 사용할 기본 상품 데이터
    items: productData,

    // 로그인 후 Firestore에서 채울 계정별 데이터
    hearts: [],
    orderList: [],
    registeredList: [],

    saveOrder: async (uid, order) => {
        if (auth.currentUser?.uid !== uid) throw new Error("로그인이 필요합니다.");
        const userRef = doc(db, "users", uid);
        const orderList = await runTransaction(db, async (transaction) => {
            const snapshot = await transaction.get(userRef);
            const data = snapshot.data();
            const existing: Order[] = data?.orderList ?? data?.OrderList ?? [];
            if (existing.some(({ id }) => id === order.id)) return existing;
            if (order.welcomeCouponDiscount && (!data?.welcomeCouponIssuedAt || existing.some(({ welcomeCouponDiscount }) => welcomeCouponDiscount))) {
                throw new Error("welcome-coupon-unavailable");
            }
            if (order.firstOrderShippingDiscount && (!data?.welcomeCouponIssuedAt || existing.length > 0)) {
                throw new Error("shipping-coupon-unavailable");
            }
            const next = [order, ...existing];
            transaction.set(userRef, { orderList: next }, { merge: true });
            return next;
        });
        if (auth.currentUser?.uid !== uid) throw new Error("로그인 계정이 변경되었습니다.");
        ordersRevision += 1;
        set({ orderList });
    },

    toggleHeart: (product) => updateHearts((saved) => {
        const { id, title, category, price, image, soldOut } = product;
        const entry: Product = { id, title, category, price, image, soldOut: Boolean(soldOut) };
        return saved.some((item) => item.id === id)
            ? saved.filter((item) => item.id !== id) : [...saved, entry];
    }, (hearts) => set({ hearts })),

    removeHearts: (ids) => {
        const selected = new Set(ids);
        return updateHearts((saved) => saved.filter(({ id }) => !selected.has(id)), (hearts) => set({ hearts }));
    },

    loadUserData: async (uid) => {
        // 로그인 중인 계정과 요청한 계정이 같은지 확인
        if (auth.currentUser?.uid !== uid) return;

        // 새 계정 데이터를 기다리는 동안 이전 목록 비우기
        set({ hearts: [], orderList: [], registeredList: [] });

        const revision = heartsRevision;
        const orderRevision = ordersRevision;
        const snapshot = await getDoc(doc(db, "users", uid));

        // 조회 도중 로그아웃하거나 계정이 바뀌면 결과 적용 멈추기
        if (auth.currentUser?.uid !== uid) return;

        const data = snapshot.data() as {
            likes?: Product[];
            orderList?: Order[];
            OrderList?: Order[];
            registeredProducts?: RegisteredProduct[];
        } | undefined;

        set({
            ...(revision === heartsRevision ? { hearts: data?.likes ?? [] } : {}),
            // 이전 코드에서 대문자로 저장한 주문 필드도 읽기
            ...(orderRevision === ordersRevision ? { orderList: data?.orderList ?? data?.OrderList ?? [] } : {}),
            registeredList: data?.registeredProducts ?? [],
        });
    },

    clearUserData: () => {
        // 로그아웃 시 화면의 목록 초기화
        set({ hearts: [], orderList: [], registeredList: [] });
    },
}));