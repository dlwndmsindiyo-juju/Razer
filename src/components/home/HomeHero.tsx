import { useState } from "react";
import { Link } from "react-router-dom";
import { heroCustomizeProductId, homeImages } from "../../data/homeData";
import { keyboardActions } from "../../data/detailData";

// 히어로 (풀폭 1920 x 760) · 커스터마이징 유도
// 영상 → 이미지 → 텍스트 순으로 표시
export const HomeHero = () => {
    const { heroVideo, hero } = homeImages;
    const [isPlaying, setIsPlaying] = useState(false);

    return (
        <section
            className="home-hero"
            style={hero ? { backgroundImage: `url(${hero})` } : undefined}
        >
            {heroVideo ? (
                <video
                    className="home-hero__video"
                    data-playing={isPlaying}
                    aria-hidden="true"
                    src={heroVideo}
                    poster={hero}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    onCanPlay={({ currentTarget: video }) => {
                        video.defaultMuted = true;
                        video.muted = true;
                        if (video.paused) void video.play().catch(() => {});
                    }}
                    onPlaying={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onError={() => setIsPlaying(false)}
                />
            ) : (
                !hero && <span className="home-hero__no-image">Hero Image</span>
            )}

            <h2 className="home-hero__title">나만의 키보드, 나만의 규칙</h2>
            <Link to={keyboardActions.customizeTo(heroCustomizeProductId)} className="home-hero__btn">커스터마이징 시작</Link>
        </section>
    );
};
