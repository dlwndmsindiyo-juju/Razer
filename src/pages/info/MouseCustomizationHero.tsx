import { useEffect, useRef, useState } from "react";

const slides = [
    { label: "2XKO 컬렉션", slug: "2xko" },
    { label: "Sabaton 컬렉션", slug: "sabaton" },
    { label: "Borderlands 4 컬렉션", slug: "borderlands-4" },
    { label: "Ironmouse 컬렉션", slug: "ironmouse" },
];

export function MouseCustomizationHero() {
    const track = useRef<HTMLDivElement>(null);
    const currentIndex = useRef(0);
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const scrollToSlide = (next: number) => {
        const element = track.current;
        const slide = element?.children[next] as HTMLElement | undefined;
        if (!element || !slide) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        element.scrollTo({
            left: slide.offsetLeft - (element.clientWidth - slide.offsetWidth) / 2,
            behavior: reducedMotion ? "instant" : "smooth",
        });
    };

    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => scrollToSlide((currentIndex.current + 1) % slides.length), 5500);
        return () => window.clearInterval(timer);
    }, [playing]);

    const syncSlide = () => {
        const element = track.current;
        if (!element) return;
        const first = element.children[0] as HTMLElement;
        const second = element.children[1] as HTMLElement;
        const step = second.offsetLeft - first.offsetLeft;
        if (!step) return;
        const next = Math.max(0, Math.min(slides.length - 1, Math.round(element.scrollLeft / step)));
        if (currentIndex.current === next) return;
        currentIndex.current = next;
        setIndex(next);
    };

    const selectSlide = (next: number) => {
        setPlaying(false);
        scrollToSlide(next);
    };

    return (
        <section className="mouse-customization-hero" aria-label="커스터마이징 배너">
            <div ref={track} className="mouse-customization-hero__slides" onScroll={syncSlide}
                onPointerDown={() => setPlaying(false)} onWheel={() => setPlaying(false)}>
                {slides.map(({ label, slug }, slideIndex) => (
                    <button key={slug} type="button" aria-label={label}
                        aria-current={slideIndex === index ? "true" : undefined} onClick={() => selectSlide(slideIndex)}>
                        <img src={`/images/customs/collections/hero-${slug}.webp`} alt="" width={1920} height={700} draggable={false} />
                    </button>
                ))}
            </div>
            <div className="mouse-customization-hero__pagination" role="group" aria-label="배너 선택">
                {slides.map(({ label }, slideIndex) => (
                    <button key={label} type="button" aria-label={label} aria-current={slideIndex === index ? "true" : undefined} onClick={() => selectSlide(slideIndex)} />
                ))}
                <button type="button" className="mouse-customization-hero__playback" aria-label={playing ? "자동 재생 일시 정지" : "자동 재생"} onClick={() => setPlaying(!playing)}>
                    <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
                </button>
            </div>
        </section>
    );
}
