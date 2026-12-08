import { useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useLoginNotice } from "../store/useLoginNotice";

// 회원 전용 동작 (장바구니 · 찜 · 구매) 앞에서 호출: 로그인 전이면 안내 토스트를 띄우고 false
export function useRequireMember() {
    const { pathname, search, hash } = useLocation();
    const user = useAuthStore((state) => state.user);
    const authReady = useAuthStore((state) => state.authReady);
    const show = useLoginNotice((state) => state.show);

    return (text = "로그인 후 이용할 수 있어요.") => {
        if (user) return true;
        if (authReady) show(text, pathname + search + hash);
        return false;
    };
}
