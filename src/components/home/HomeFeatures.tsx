import { Link } from "react-router-dom";

// 서비스별 주문 조회 및 안내 바로가기
const faq = "/info/service/faq";
const features = [
    { icon: "/icons/delivery.svg", title: "주문 배송", description: "내 주문 및 배송 현황을 확인하세요.", to: "/mypage?tab=orders" },
    { icon: "/icons/exchange.svg", title: "교환 · 반품", description: "교환과 반품 접수 방법을 확인하세요.", to: `${faq}?topic=returns&open=returns-request` },
    { icon: "/icons/service.svg", title: "A/S 안내", description: "제품 점검과 수리 접수 방법을 확인하세요.", to: `${faq}?topic=questions&open=warranty-6` },
    { icon: "/icons/inquiry.svg", title: "1:1 문의", description: "궁금한 점을 편하게 문의하세요.", to: `${faq}?topic=contact` },
];

export const HomeFeatures = () => {
    return (
        <section className="home-features">
            <ul className="home-features__list">
                {features.map((feature) => (
                    <li key={feature.title}>
                        <Link to={feature.to} className="home-features__card">
                            <span className="home-features__icon">
                                <img src={feature.icon} alt="" />
                            </span>
                            <strong className="home-features__title">{feature.title}</strong>
                            <p className="home-features__desc">{feature.description}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
};
