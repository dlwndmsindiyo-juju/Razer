import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PlaybackIcon } from "../../components/common/PlaybackIcon";

const mouseSlides = [
    { label: "2XKO 컬렉션", slug: "2xko" },
    { label: "Sabaton 컬렉션", slug: "sabaton" },
    { label: "Borderlands 4 컬렉션", slug: "borderlands-4" },
    { label: "Ironmouse 컬렉션", slug: "ironmouse" },
];

const keyboardSlides = [
    { label: "붕괴: 스타레일 컬렉션", slug: "honkai-star-rail" },
    { label: "명조: 워더링 웨이브 컬렉션", slug: "wuthering-waves" },
    { label: "BLACKPINK 컬렉션", slug: "blackpink" },
];

const mouseLoop = [...mouseSlides, ...mouseSlides, ...mouseSlides];
const keyboardLoop = [...keyboardSlides, ...keyboardSlides, ...keyboardSlides];

function scrollToSlide(track: HTMLDivElement | null, position: number, animate = true) {
    const slide = track?.children[position] as HTMLElement | undefined;
    if (!track || !slide) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
        left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
        behavior: animate && !reduceMotion ? "smooth" : "instant",
    });
}

export function MouseCustomizationHero({ keyboard = false }: { keyboard?: boolean }) {
    const slides = keyboard ? keyboardSlides : mouseSlides;
    const loopSlides = keyboard ? keyboardLoop : mouseLoop;
    const slideCount = slides.length;
    const imageBase = keyboard ? "/images/customize/keyboard" : "/images/customs/collections";
    const track = useRef<HTMLDivElement>(null);
    const currentPosition = useRef(slideCount);
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    useLayoutEffect(() => {
        scrollToSlide(track.current, slideCount, false);
    }, [slideCount]);

    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => scrollToSlide(track.current, currentPosition.current + 1), 5500);
        return () => window.clearInterval(timer);
    }, [playing]);

    const syncSlide = () => {
        const element = track.current;
        if (!element) return;
        const first = element.children[0] as HTMLElement;
        const second = element.children[1] as HTMLElement;
        const step = second.offsetLeft - first.offsetLeft;
        if (!step) return;
        const next = Math.max(0, Math.min(loopSlides.length - 1, Math.round(element.scrollLeft / step)));
        if (currentPosition.current === next) return;
        currentPosition.current = next;
        setIndex(next % slideCount);
    };

    const resetLoopPosition = () => {
        const position = currentPosition.current;
        if (position >= slideCount && position < slideCount * 2) return;
        currentPosition.current = slideCount + position % slideCount;
        scrollToSlide(track.current, currentPosition.current, false);
    };

    const selectSlide = (next: number) => {
        setPlaying(false);
        scrollToSlide(track.current, next);
    };

    const selectPage = (next: number) => {
        const offset = (next - index + slideCount) % slideCount;
        const step = offset > slideCount / 2 ? offset - slideCount : offset;
        selectSlide(currentPosition.current + step);
    };

    return (
        <section className={`mouse-customization-hero${keyboard ? " is-keyboard" : ""}`} aria-label="커스터마이징 배너">
            <div ref={track} className="mouse-customization-hero__slides" onScroll={syncSlide} onScrollEnd={resetLoopPosition}
                onPointerDown={() => setPlaying(false)} onWheel={() => setPlaying(false)}>
                {loopSlides.map(({ label, slug }, position) => (
                    <button key={position} type="button" aria-label={label}
                        aria-hidden={position < slideCount || position >= slideCount * 2 ? true : undefined}
                        tabIndex={position < slideCount || position >= slideCount * 2 ? -1 : undefined}
                        aria-current={position % slideCount === index ? "true" : undefined} onClick={() => selectSlide(position)}>
                        <img src={`${imageBase}/hero-${slug}.webp`} alt=""
                            width={keyboard ? 1439 : 1920} height={keyboard ? 483 : 700} draggable={false} />
                    </button>
                ))}
            </div>
            <div className="mouse-customization-hero__pagination" role="group" aria-label="배너 선택">
                {slides.map(({ label }, slideIndex) => (
                    <button key={label} type="button" aria-label={label} aria-current={slideIndex === index ? "true" : undefined} onClick={() => selectPage(slideIndex)} />
                ))}
                <button type="button" className="mouse-customization-hero__playback" aria-label={playing ? "자동 재생 일시 정지" : "자동 재생"} onClick={() => setPlaying(!playing)}>
                    <span aria-hidden="true"><PlaybackIcon playing={playing} /></span>
                </button>
            </div>
        </section>
    );
}
