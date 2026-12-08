import { create } from "zustand";

// 로그인 전 장바구니 · 찜 · 구매를 누르면 띄우는 안내 토스트 (App 에서 한 곳에 표시)
interface LoginNoticeState {
    notice: { text: string; from: string; at: number } | null;
    show: (text: string, from: string) => void;
    hide: () => void;
}

export const useLoginNotice = create<LoginNoticeState>((set) => ({
    notice: null,
    show: (text, from) => set({ notice: { text, from, at: Date.now() } }),
    hide: () => set({ notice: null }),
}));
