import { Link } from "react-router-dom";

export function HomePromoBanner() {
    return (
        <section className="home-promo" aria-label="프로모션 배너">
            <video className="home-promo__video" src="/videos/EVA-banner.mp4" aria-label="EVA 컬렉션 프로모션 영상"
                autoPlay muted loop playsInline preload="metadata" />
            <div className="home-promo__content">
                <h2>Evangelion (EVA-01) Edition</h2>
                <p>오직 레이저에서만 만나볼 수 있는 콜라보레이션</p>
                <Link className="btn btn--primary" to="/products/keyboards/1002">제품 상세 보기</Link>
            </div>
        </section>
    );
}
