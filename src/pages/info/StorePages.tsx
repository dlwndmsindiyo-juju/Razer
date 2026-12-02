import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AuthModal } from "../../components/auth/AuthModal";
import { useAuthStore } from "../../store/useAuthStore";
import { collabs, getCollabPath } from "../../data/collabData";
import { buyingGuideImages, exclusiveImages, membershipImages } from "../../data/pageImages";
import { getProductsByCollection, productData } from "../../data/productData";
import { popularKeywords } from "../../data/searchData";
import { firstOrderShippingCoupon, welcomeCoupon } from "../../data/membershipData";
import type { ProductCategory } from "../../types/product";
import { CatalogCard, PageHeading, PageHero, ProductRail } from "./PageLayout";
import { Search } from "../Search";

const exploreProducts = [...new Map(productData.map((product) => [product.id, product])).values()];
const popularProductIds = new Set(popularKeywords.flatMap((keyword) => {
    const product = exploreProducts.find(({ title, soldOut, price }) =>
        !soldOut && price !== null && title.startsWith(`Razer ${keyword}`));
    return product ? [product.id] : [];
}));
const otherExploreProducts = exploreProducts.filter(({ id }) => !popularProductIds.has(id));

function orderExploreProducts() {
    const popularCards = exploreProducts.filter(({ id }) => popularProductIds.has(id));
    for (let index = popularCards.length - 1; index > 0; index--) {
        const target = Math.floor(Math.random() * (index + 1));
        [popularCards[index], popularCards[target]] = [popularCards[target], popularCards[index]];
    }
    return [...popularCards, ...otherExploreProducts];
}

export function ProductExplorePage() {
    const [products] = useState(orderExploreProducts);
    return <Search title="Razer 더 알아보기" products={products} catalogOverview />;
}

const programs = [
    ["파트너 및 제휴사", "Razer 제휴 프로그램은 내 웹사이트에 배너 또는 링크를 배치하여 팔로워에게 Razer.com에서의 쇼핑을 추천하고 커미션을 받을 수 있는 기회입니다.\n방문자가 구매를 완료하면 Razer 제품 판매 금액의 최대 10%를 커미션으로 획득할 수 있습니다.", buyingGuideImages.affiliate],
    ["교육 프로그램", "Razer 교육 프로그램은 학생들에게 고성능 게이밍 주변기기 및 Razer Blade 게이밍 노트북에 대한 독점 혜택을 제공합니다.\n작업할 때도 게임 플레이를 즐길 때도 최대 15% 할인된 Razer 장비로 최대의 잠재력을 발휘하세요.", buyingGuideImages.education],
    ["협력사 지원 프로그램", "당사는 비전을 공유하고 당사가 하는 일을 믿어주시는, 같은 마음을 가진 파트너 분들을 소중하게 생각하기에 파트너 분들을 지원하는 데 주력하고 있습니다.\nRazer 협력사 스토어만을 위한 전용 혜택으로 가입하여 더 많은 것을 누려보세요.", buyingGuideImages.partner],
];

export function BuyingGuidePage() {
    return <div className="design-page design-buying">
        <PageHeading title="RAZER 프로그램 및 혜택" description="Razer.com에서 현재 진행 중인 프로그램으로 어떤 혜택을 받을 수 있는지 확인하세요." />
        <div className="design-container design-container--narrow design-stack">
            {programs.map(([title, text, image], index) => <div key={title}>
                <div className="design-buying__number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
                <div className="design-panel design-buying__program">
                    <img src={image} alt="" loading="lazy" />
                    <div><h2>{title}</h2>{text.split("\n").map((line) => <p key={line}>{line}</p>)}</div>
                </div>
            </div>)}
        </div>
    </div>;
}

const hardware: [ProductCategory, string][] = [["mice", "마우스"], ["mousepads", "마우스 패드"], ["keyboards", "키보드"], ["controllers", "컨트롤러"]];
const exclusiveProducts = getProductsByCollection("exclusive");
const carbonProducts = exclusiveProducts.filter(({ title }) => /^Razer (Viper V4 Pro|DeathAdder V4 Pro) - Carbon Fiber Edition$/i.test(title));
const otherExclusiveProducts = exclusiveProducts.filter(({ title }) => /^Razer (Viper V4 Pro - Esports Green Edition|Raiju V3 Pro Signature Edition)$/i.test(title));
const featuredGroups = [
    { title: "RAZER 카본 파이버 컬렉션", products: carbonProducts },
    { title: "Razer 굿즈", products: otherExclusiveProducts },
];
const featuredCollabCards = [
    ["honkai", exclusiveImages.collabs.honkai, "RAZER | HONKAI : STAR RAIL | CTRL + ALT + WIN", "모든 전투가 하나의 게임에 불과한 은하계에서, 무적 모드로 플레이하는 게이머는 오직 단 한 명뿐입니다."],
    ["evangelion", exclusiveImages.collabs.evangelion, "RAZER | EVANGELION (EVA-01) | EVA-01의 힘을 깨우다", "새로운 Razer | EVANGELION(EVA-01) 컬렉션으로 EVA-01을 손에 넣으세요."],
    ["pompompurin", exclusiveImages.collabs.pompompurin, "RAZER | POMPOMPURIN™ | 푸딩이 선사하는 즐거운 플레이", "명랑하고 장난기 넘치며 거부할 수 없이 귀여운 Razer | 폼폼푸린 컬렉션으로 골든 리트리버의 활기찬 에너지를 책상 위에서 만나보세요."],
    ["wuthering", exclusiveImages.collabs.wuthering, "RAZER | WUTHERING WAVES | 손 안에서 울리는 공명", "애니메이션에서 영감을 받은 게이밍 주변기기 Razer | 명조: 워더링 웨이브 컬렉션으로 여러분의 길을 밝히세요."],
    ["blackpink", exclusiveImages.collabs.blackpink, "RAZER X BLACKPINK | 플레이를 핑크로 물들이세요", "시선을 사로잡는 BLACKPINK x Razer 컬렉션과 함께 스포트라이트의 중심에 서보세요."],
];

export function ExclusivesPage() {
    const [category, setCategory] = useState<ProductCategory>("mice");
    const hardwareProducts = exclusiveProducts.filter((item) => item.category === category || item.categories?.includes(category));
    return <div className="design-page design-exclusive">
        <PageHero src={exclusiveImages.hero} mobileSrc={exclusiveImages.heroMobile} />
        <div className="design-container">
            <PageHeading title="Razer 굿즈" description="공식 온라인 스토어에서만 구매할 수 있는 고유한 제품을 알아보세요" />
            <div className="design-grid design-grid--two design-exclusive__featured">
                {featuredGroups.map(({ title, products }) =>
                    <section key={title} className="design-stack">
                        <div className="design-exclusive__label"><p>프로를 위한</p><h2>{title}</h2></div>
                        <div className="design-grid design-grid--two design-product-pair">{products.map((product) =>
                            <CatalogCard key={product.id} product={product} featured />)}</div>
                    </section>)}
            </div>
            <PageHeading title="PC 관련 기기" description="공식 온라인 스토어에서만 구매할 수 있는 PC 관련 기기들을 알아보세요" as="h2" />
            <div className="design-tabs design-tabs--accent" aria-label="PC 관련 기기">
                {hardware.map(([key, label]) => <button type="button" key={key} onClick={() => setCategory(key)} aria-pressed={category === key}>{label}</button>)}
            </div>
            <ProductRail key={category} title="PC 관련 기기" products={hardwareProducts.slice(0, 8)} />
            <PageHeading title="Razer 콜라보 제품" description="Razer와 콜라보한 제품들을 만나보세요" as="h2" />
            <div className="design-grid design-grid--two">
                {featuredCollabCards.map(([slug, image, title, description]) => {
                    const collab = collabs.find((item) => item.slug.includes(slug));
                    return <div key={slug} className="design-media-card">
                        <img src={image} alt="" loading="lazy" />
                        <h3>{title}</h3>
                        <p>{description}</p>
                        <Link className="design-explore" to={collab ? getCollabPath(collab.slug) : "/products/collab"}>
                            EXPLORE <img src={exclusiveImages.explore} alt="" />
                        </Link>
                    </div>;
                })}
            </div>
        </div>
    </div>;
}

const membershipTiers = [
    { name: "WELCOME", color: "welcome", criteria: "가입 즉시", discount: "", limit: "" },
    { name: "SILVER", color: "silver", mark: "S", criteria: "200,000원 미만", discount: "5% 할인쿠폰 2장", limit: "10,000원" },
    { name: "GOLD", color: "gold", mark: "G", criteria: "600,000원 미만", discount: "10% 할인쿠폰 2장", limit: "20,000원" },
    { name: "VIP", color: "vip", mark: "V", criteria: "1,000,000원 미만", discount: "15% 할인쿠폰 2장", limit: "50,000원" },
];

const membershipNotices = [
    { title: "멤버십 유의사항", lines: [
        "회원 등급은 직전 6개월간의 구매 실적을 반영하여 매월 1일 적용됩니다.",
        "회원 등급은 구매 금액에서 적립금과 쿠폰 사용액을 제외한 실제 결제 금액을 기준으로 산정됩니다.",
        "월별 특가 상품에 따라 쿠폰 또는 적립금 사용이 불가할 수 있습니다.",
        "등급별 혜택은 당사 사정에 따라 변경될 수 있습니다.",
        "비회원 및 네이버페이 구매 고객은 멤버십 혜택을 받을 수 없습니다.",
        "쿠폰은 주문서당 1개만 적용 가능합니다.",
        "생일 쿠폰은 생일 당일 발급되며 발급일 이후 15일간 사용 가능합니다.",
        "첫 구매 감사쿠폰은 구매확정 이후 자동 발급됩니다.",
        "쿠폰 종류별 사용 기준 금액과 최대 사용 가능 금액은 마이페이지의 쿠폰 메뉴에서 확인할 수 있습니다.",
        "회원 등급은 6개월 단위로 유지되며, 해당 기간 내 구매한 제품이 없으면 등급이 변동될 수 있습니다.",
    ] },
    { title: "적립금 유의사항", lines: [
        "적립금은 판매가 기준 최대 20%까지 사용 가능합니다.",
        "적립금은 최소 1천원 이상부터 사용 가능합니다.",
        "적립금으로 배송비를 결제할 수 없습니다.",
    ] },
];

export function MembershipPage() {
    const isMember = useAuthStore((state) => Boolean(state.user));
    const [showMemberNotice, setShowMemberNotice] = useState(false);
    const signupButton = useRef<HTMLButtonElement>(null);
    const closeMemberNotice = useCallback(() => {
        setShowMemberNotice(false);
        signupButton.current?.focus();
    }, []);
    const signupLabel = <>회원가입 하러가기 <img src="/icons/ui/chevron-right.svg" alt="" /></>;

    return <div className="design-page membership-tiers">
        <PageHero src={membershipImages.hero} mobileSrc={membershipImages.heroCompact}>
            <div className="membership-tiers__intro">
                <strong>Razer Membership</strong>
                <h1>레이저 회원 혜택</h1>
                <p>회원가입 한 번으로 받을 수 있는<span className="text-line">레이저의 모든 회원 혜택을 지금 바로 만나보세요.</span></p>
            </div>
        </PageHero>
        <div className="membership-tiers__body">
            <section className="membership-tiers__section">
                <span className="membership-tiers__label">BENEFIT 1</span>
                <h2>회원가입 혜택</h2>
                <p className="membership-tiers__signup-description">
                    <span className="text-line">회원가입 시 적립금 5,000원과 무료배송 쿠폰이 발급됩니다.</span>
                    <span className="text-line">회원가입 후 쿠폰함을 확인해보세요.</span>
                </p>
                <ul className="membership-tiers__coupons">
                    <li><img src={welcomeCoupon.image} alt={welcomeCoupon.name + " 5,000원"} width={205} height={122} /></li>
                    <li><img src={firstOrderShippingCoupon.image} alt={firstOrderShippingCoupon.name} width={205} height={122} /></li>
                </ul>
                {isMember ? <button type="button" ref={signupButton} className="btn btn--primary membership-tiers__signup"
                    aria-haspopup="dialog" onClick={() => setShowMemberNotice(true)}>{signupLabel}</button>
                    : <Link className="btn btn--primary membership-tiers__signup" to="/signup">{signupLabel}</Link>}
            </section>
            <section className="membership-tiers__section" aria-labelledby="membership-tier-heading">
                <span className="membership-tiers__label">BENEFIT 2</span>
                <h2 id="membership-tier-heading">등급별 혜택</h2>
                <p className="membership-tiers__signup-description">
                    <span className="text-line">WELCOME 회원은 첫 주문에 무료배송이 자동 적용됩니다.</span>
                    <span className="text-line">SILVER·GOLD·VIP 회원은 모든 주문에 무료배송이 자동 적용됩니다.</span>
                </p>
                <div className="membership-tiers__table-scroll" role="region" aria-labelledby="membership-tier-heading" tabIndex={0}>
                    <table className="membership-tiers__table-wide">
                        <thead><tr>
                            <td className="membership-tiers__corner" />
                            {membershipTiers.map(({ name, color, mark }) => <th key={name} scope="col" data-tier={color}>
                                {mark && <span className="membership-tiers__mark" aria-hidden="true">{mark}</span>}{name}
                            </th>)}
                        </tr></thead>
                        <tbody>
                            <tr><th scope="row">기준</th>{membershipTiers.map(({ name, criteria }) => <td key={name}>{criteria}</td>)}</tr>
                            <tr><th scope="row">적립금</th><td>신규가입 5,000원</td><td colSpan={3}>구매 금액의 1%<span className="text-line">추가 적립</span></td></tr>
                            <tr><th scope="row">할인혜택</th>{membershipTiers.map(({ name, discount, limit }) => <td key={name}>
                                {discount || "-"}{limit && <span className="text-line">(최대 {limit})</span>}
                            </td>)}</tr>
                        </tbody>
                    </table>
                    <table className="membership-tiers__table-compact">
                        <thead><tr>
                            <td className="membership-tiers__corner" />
                            <th scope="col">기준</th><th scope="col">적립금</th><th scope="col">할인혜택</th>
                        </tr></thead>
                        <tbody>{membershipTiers.map(({ name, color, mark, criteria, discount, limit }) => <tr key={name}>
                            <th scope="row" data-tier={color}>
                                {mark && <span className="membership-tiers__mark" aria-hidden="true">{mark}</span>}
                                {name}
                            </th>
                            <td>{criteria}</td>
                            {color === "welcome" && <td>신규가입 5,000원</td>}
                            {color === "silver" && <td rowSpan={membershipTiers.length - 1}>구매 금액의 1%<span className="text-line">추가 적립</span></td>}
                            <td>{discount || "-"}{limit && <span className="text-line">(최대 {limit})</span>}</td>
                        </tr>)}</tbody>
                    </table>
                </div>
            </section>
            <div className="membership-tiers__notices">
                {membershipNotices.map(({ title, lines }) => <section key={title}>
                    <h2><img src={membershipImages.info} alt="" />{title}</h2>
                    <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
                </section>)}
            </div>
        </div>
        {showMemberNotice && isMember && <AuthModal title="이미 회원입니다" onClose={closeMemberNotice}
            actions={<button type="button" className="auth-modal__btn auth-modal__btn--primary" onClick={closeMemberNotice}>확인</button>}>
            <p>이미 Razer 회원으로 로그인하셨어요.</p>
        </AuthModal>}
    </div>;
}
