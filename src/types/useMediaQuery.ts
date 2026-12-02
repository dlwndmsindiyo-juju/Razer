import { useSyncExternalStore } from "react";

// 미디어 쿼리 일치 여부 (화면 너비가 바뀌면 다시 그림)
// 예: useMediaQuery("(max-width: 699px)") → 모바일이면 true
export function useMediaQuery(query: string) {
    return useSyncExternalStore(
        (onChange) => {
            const list = window.matchMedia(query);
            list.addEventListener("change", onChange);
            return () => list.removeEventListener("change", onChange);
        },
        () => window.matchMedia(query).matches,
        () => false,
    );
}
