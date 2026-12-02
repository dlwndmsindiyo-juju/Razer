import { useEffect, useRef, useState } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

const banners = [
    { title: "EVA 컬렉션", src: "/videos/EVA-banner.mp4" },
    { title: "마우스", src: "/videos/mouse-banner.mp4" },
];

export function HomePromoBanner() {
    const swiper = useRef<SwiperInstance>(null);
    const videos = useRef<(HTMLVideoElement | null)[]>([]);
    const [active, setActive] = useState(0);

    useEffect(() => {
        videos.current.forEach((video, index) => {
            if (index === active) void video?.play().catch(() => {});
            else video?.pause();
        });
    }, [active]);

    return <section className="home-promo" aria-label="프로모션 배너">
        <Swiper className="home-promo__slides" grabCursor onSwiper={(instance) => { swiper.current = instance; }}
            onSlideChange={({ activeIndex }) => setActive(activeIndex)}>
            {banners.map(({ title, src }, index) => <SwiperSlide key={src} aria-hidden={active !== index}>
                <video className="home-promo__video" ref={(element) => { videos.current[index] = element; }}
                    aria-label={`${title} 프로모션 영상`} src={src} muted loop playsInline preload="metadata" />
            </SwiperSlide>)}
        </Swiper>
        <div className="home-promo__pagination" role="group" aria-label="프로모션 배너 선택">
            {banners.map(({ title, src }, index) => <button key={src} type="button" aria-label={`${title} 배너 보기`}
                aria-pressed={active === index} onClick={() => swiper.current?.slideTo(index)} />)}
        </div>
    </section>;
}
