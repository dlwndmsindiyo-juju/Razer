import { useEffect, type RefObject } from "react";

// 스크롤 등장: 요소 윗부분이 화면 높이 90% 선에 닿으면 아래에서 떠오름 (스타일: App.scss .scroll-reveal)
// - target 만: 그 요소 하나
// - items: target 안의 카드들을 하나씩 (같이 보이게 된 카드끼리 순서대로 0.12초씩 늦게)
// - group: target 이 보이면 안의 items 를 한꺼번에 차례로 (가로 스크롤 카드처럼 옆으로 숨은 카드용)
export type RevealTarget = { target: string; items?: string; group?: boolean };

const STEP = 0.12; // 카드 사이 간격 (초)
const DURATION = 800; // 등장 시간 (ms) · 끝나면 클래스를 지워 원래 스타일 (hover 등)로 돌아감

export function useScrollReveal(root: RefObject<HTMLElement | null>, targets: readonly RevealTarget[]) {
    useEffect(() => {
        const scope = root.current;
        if (!scope || typeof IntersectionObserver === "undefined") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const members = new Map<Element, HTMLElement[]>(); // 관찰하는 요소 → 함께 등장할 요소들
        const timers: number[] = [];
        for (const { target, items, group } of targets) {
            scope.querySelectorAll<HTMLElement>(target).forEach((element) => {
                const list = items ? [...element.querySelectorAll<HTMLElement>(items)] : [element];
                list.forEach((item) => item.classList.add("scroll-reveal"));
                if (group || !items) members.set(element, list);
                else list.forEach((item) => members.set(item, [item]));
            });
        }

        const show = (items: HTMLElement[], start: number) => items.forEach((item, index) => {
            const delay = (start + index) * STEP;
            item.style.setProperty("--reveal-delay", `${delay}s`);
            item.classList.add("is-revealed");
            timers.push(window.setTimeout(() => {
                item.classList.remove("scroll-reveal", "is-revealed");
                item.style.removeProperty("--reveal-delay");
            }, delay * 1000 + DURATION));
        });

        const observer = new IntersectionObserver((entries) => {
            // 이번에 보이게 된 것 (이미 지나간 것 포함) · 화면 순서대로 차례 등장
            const ready = entries.filter((entry) => entry.isIntersecting || entry.boundingClientRect.top < 0)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
            let order = 0;
            for (const entry of ready) {
                const items = members.get(entry.target) ?? [];
                show(items, order);
                order += items.length;
                observer.unobserve(entry.target);
            }
        }, { rootMargin: "0px 0px -10% 0px" });
        members.forEach((_, element) => observer.observe(element));

        return () => {
            observer.disconnect();
            timers.forEach(window.clearTimeout);
            members.forEach((items) => items.forEach((item) => {
                item.classList.remove("scroll-reveal", "is-revealed");
                item.style.removeProperty("--reveal-delay");
            }));
        };
    }, [root, targets]);
}
