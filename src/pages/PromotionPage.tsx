import { useState } from "react";
import { Link } from "react-router-dom";
import {
    COLLAB_GRID_COUNT,
    collabs,
    featuredCollab,
    findCollab,
    getCollabCopy,
    getCollabCover,
    getCollabHeading,
    getCollabPath,
    promotionFaq,
} from "../data/collabData";
import { getProductById } from "../data/productData";
import type { Product } from "../types/product";
import { ImageOrText } from "../components/common/ImageOrText";
import { CollabStrip } from "../components/promotion/CollabStrip";
import { FaqList } from "../components/promotion/FaqList";
import { Breadcrumb } from "../components/common/Breadcrumb";
import { useMediaQuery } from "../types/useMediaQuery";

// 프로모션 알아보기 (/info/promotion/promotions · 왼쪽 메뉴의 "프로모션 알아보기"를 누르면 이 화면)
// 대표 이미지 → 로고 띠 → 대표 컬렉션 상품 3개 → 콜라보 제품(8개 + 더 보기) → FAQ
export const PromotionPage = () => {
    const [showAll, setShowAll] = useState(false);
    // 태블릿 시안: 콜라보 3열 x 2줄 (6개) + "전체 보기"
    const isTablet = useMediaQuery("(min-width: 700px) and (max-width: 1399px)");
    const gridCount = isTablet ? 6 : COLLAB_GRID_COUNT;
    const featured = findCollab(featuredCollab.slug) ?? collabs[0];
    const featuredProducts = featuredCollab.productIds
        .map((id) => getProductById(id))
        .filter((p): p is Product => !!p);
    // 전체 보기: 종료된 이벤트는 항상 맨 아래 (나머지 순서는 그대로)
    // 모바일: 가로 슬라이드라 처음부터 전체 (종료된 이벤트는 맨 뒤)
    const isPhone = useMediaQuery("(max-width: 699px)");
    const visibleCollabs = showAll || isPhone
        ? [...collabs.filter((c) => !c.ended), ...collabs.filter((c) => c.ended)]
        : collabs.slice(0, gridCount);

    return (
        <div className="promotion">
            {/* 대표 이미지 (누르면 대표 컬렉션 상세) */}
            <Link to={getCollabPath(featured.slug)} className="promotion__hero" aria-label={`${featured.name} 컬렉션 보기`}>
                <ImageOrText src={featuredCollab.hero} alt={featured.name} label="Promotion Image" />
            </Link>
            <CollabStrip collab={featured} />
            {/* 경로: 로고 띠 아래 */}
            <Breadcrumb inline />

            {/* 대표 컬렉션 상품 3개 */}
            <section className="promotion__featured promo-container">
                <ul className="promotion__cards">
                    {featuredProducts.map((product) => {
                        const { model, edition } = getCollabHeading(product, featured);
                        const to = `/products/${product.category}/${product.id}`;
                        return (
                            <li key={product.id}>
                                <Link to={to} className="promotion__card">
                                    <span className="promotion__card-img">
                                        <ImageOrText src={product.gallery?.[0] ?? product.image} alt={product.title} label="Product Image" />
                                    </span>
                                    <strong className="promotion__card-title">
                                        {model} {edition}
                                    </strong>
                                    <p className="promotion__card-desc">{getCollabCopy(product, featured)}</p>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>

            {/* 콜라보 제품 */}
            <section className="promotion__collabs promo-container">
                <div className="promotion__head">
                    <h2 className="promotion__title">콜라보 제품</h2>
                    {collabs.length > gridCount && (
                        <button type="button" className="promotion__more" onClick={() => setShowAll((v) => !v)}>
                            {showAll ? "접기 ↑" : isTablet ? "전체 보기 →" : "더 보기 →"}
                        </button>
                    )}
                </div>
                <ul className="promotion__grid">
                    {visibleCollabs.map((collab) => {
                        const card = (
                            <>
                                <span className="promotion__collab-img">
                                    <ImageOrText src={getCollabCover(collab)} alt={collab.name} label={collab.name} />
                                    {collab.ended && <span className="promotion__collab-ended">종료된 이벤트 입니다.</span>}
                                </span>
                                <strong className="promotion__collab-name">{collab.name}</strong>
                            </>
                        );
                        return (
                            <li key={collab.slug}>
                                {/* 종료된 이벤트는 누를 수 없음 */}
                                {collab.ended ? (
                                    <div className="promotion__collab promotion__collab--ended" aria-disabled="true">
                                        {card}
                                    </div>
                                ) : (
                                    <Link to={getCollabPath(collab.slug)} className="promotion__collab">
                                        {card}
                                    </Link>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </section>

            {/* FAQ */}
            <section className="promotion__faq promo-container">
                <h2 className="promotion__title">자주 묻는 질문 (FAQ)</h2>
                <FaqList items={promotionFaq} />
            </section>

        </div>
    );
};
