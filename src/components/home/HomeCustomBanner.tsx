import { Link } from "react-router-dom";

// 커스터마이징 배너 (가장 많이 사용하는 제품 아래 · 1680 x 569) → 커스터마이징 페이지
export function HomeCustomBanner() {
    return (
        <section className="home-custom" aria-label="커스터마이징 배너">
            <img className="home-custom__image" src="/images/home/custom-banner.webp" width={1680} height={569} loading="lazy"
                alt="산리오 캐릭터 디자인의 Razer 마우스와 마우스 패드" />
            <Link className="home-custom__cta" to="/info/promotion/custom">커스터마이징 바로가기</Link>
        </section>
    );
}
