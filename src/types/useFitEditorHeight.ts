import { useLayoutEffect, type RefObject } from "react";

// 커스터마이징 상세 (PC): 미리보기 높이를 화면에 맞춰 아래 버튼 줄까지 한눈에 보이게
// 미리보기 위치 + 아래 버튼 줄 높이 + 아래 여백을 뺀 높이를 --editor-fit-height 로 (CSS 에서 PC 만 사용)
export function useFitEditorHeight(
    workspace: RefObject<HTMLElement | null>,
    toolbar: RefObject<HTMLElement | null>,
    enabled = true,
) {
    useLayoutEffect(() => {
        const area = workspace.current;
        const controls = toolbar.current;
        if (!enabled || !area || !controls) return;

        const fit = () => {
            const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            const top = area.getBoundingClientRect().top + window.scrollY;
            const bottomGap = 1.5 * rootFont;
            const available = window.innerHeight - top - controls.offsetHeight - bottomGap;
            area.style.setProperty("--editor-fit-height", `${Math.round(available)}px`);
        };

        // 헤더 · 띠 배너 닫기 · 제목 줄 높이 변화에도 다시 맞춤
        const observer = new ResizeObserver(fit);
        observer.observe(document.body);
        observer.observe(controls);
        window.addEventListener("resize", fit);
        fit();
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", fit);
            area.style.removeProperty("--editor-fit-height");
        };
    }, [workspace, toolbar, enabled]);
}
