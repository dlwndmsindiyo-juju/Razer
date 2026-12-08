import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumb } from "../../components/common/Breadcrumb";
import { Collapse } from "../../components/common/Collapse";
import { aboutCopy } from "../../data/editorialData";
import {
    careerFacts, careerHeadquarters, careerOffices, careerOpeningsPath, careerSections, razerCareBenefits, razerCareNotes, razerCarePeriods,
    razerCarePlans, sustainabilityNote, sustainabilityPillars, zventuresFocus, type InfoCard,
} from "../../data/companyData";
import { aboutImages, supportImages, warrantyImages } from "../../data/pageImages";
import { PageHero } from "./PageLayout";
import { useScrollReveal, type RevealTarget } from "../../types/useScrollReveal";
import { useMediaQuery } from "../../types/useMediaQuery";

// 예전 외부 링크(razer.com · careers · zVentures · RazerCare)를 대신하는 사이트 안 페이지

// 위쪽 배너 + 제목 + 소개 문단
function CompanyIntro({ banner, title, lead, text, display = false }: {
    banner?: string; title: string; lead?: string; text?: string; display?: boolean;
}) {
    return <>
        {banner && <>
            <div className="design-company__banner"><img src={banner} alt="" /></div>
            <Breadcrumb inline />
        </>}
        <section className="design-container design-company__intro">
            <h1 className={"design-company__title" + (display ? " design-display" : "")}>{title}</h1>
            {lead && <p className="design-company__lead">{lead}</p>}
            {text && <p className="design-display-text">{text}</p>}
        </section>
    </>;
}

// 카드 목록 (링크가 있으면 카드 전체가 링크)
function CardGrid({ title, cards }: { title?: string; cards: InfoCard[] }) {
    return <section className="design-container design-company__section">
        {title && <h2 className="design-company__heading">{title}</h2>}
        <ul className="design-company__cards">
            {cards.map((card) => {
                const body = <>
                    <h3>{card.title}</h3>
                    <p>{card.text}</p>
                    {card.to && <img className="design-company__arrow" src={supportImages.arrow} alt="" />}
                </>;
                return <li key={card.title}>
                    {card.to ? <Link className="design-company__card is-link" to={card.to}>{body}</Link> : <div className="design-company__card">{body}</div>}
                </li>;
            })}
        </ul>
    </section>;
}

// ---------- 지속가능성 ----------
export function SustainabilityPage() {
    return <div className="design-page design-company">
        <CompanyIntro banner={aboutImages.sustainabilityBanner} title="#GOGREENWITHRAZER" display lead="지속 가능한 미래를 향한 Razer의 약속" text={aboutCopy[7]} />
        <CardGrid title="4가지 실천" cards={sustainabilityPillars} />
        <section className="design-container design-company__section">
            <p className="design-company__note">{sustainabilityNote}</p>
        </section>
    </div>;
}

// ---------- 채용 ----------
const officesByCountry = new Map<string, typeof careerOffices>();
for (const office of careerOffices) {
    const offices = officesByCountry.get(office.country) ?? [];
    offices.push(office);
    officesByCountry.set(office.country, offices);
}

function CareerOfficeGroup({ country, offices }: { country: string; offices: typeof careerOffices }) {
    const [open, setOpen] = useState(false);
    const addressesId = useId();

    return <li>
        <button type="button" className="design-careers__office-toggle" aria-expanded={open}
            aria-controls={addressesId} onClick={() => setOpen(!open)}>
            <img className="design-careers__flag" src={`/icons/flags/${offices[0].flag}.svg`} alt="" width={21} height={21} />
            {country}
        </button>
        <Collapse open={open} id={addressesId}>
            <div className="design-careers__office-addresses">
                {offices.map(({ name, lines }) => <div key={name}>
                    <h4>{name}</h4>
                    <address>{lines.join("\n")}</address>
                </div>)}
            </div>
        </Collapse>
    </li>;
}

// 모바일: 나라 목록을 드롭다운 하나로 · 고른 나라의 사무소 주소를 아래 카드로
function CareerOfficePicker() {
    const countries = [...officesByCountry];
    const [country, setCountry] = useState(countries[0][0]);
    const [open, setOpen] = useState(false);
    const listId = useId();
    const box = useRef<HTMLDivElement>(null);
    const offices = officesByCountry.get(country) ?? [];
    const flag = (name: string) => `/icons/flags/${officesByCountry.get(name)?.[0].flag}.svg`;

    // 바깥을 누르거나 Esc 로 닫기
    useEffect(() => {
        if (!open) return;
        const close = (event: Event) => {
            if (event instanceof KeyboardEvent ? event.key === "Escape" : !box.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", close);
        document.addEventListener("keydown", close);
        return () => {
            document.removeEventListener("pointerdown", close);
            document.removeEventListener("keydown", close);
        };
    }, [open]);

    return <div className="design-careers__office-picker">
        <div className="design-careers__office-select" ref={box}>
            <button type="button" className="design-careers__office-toggle" aria-haspopup="listbox" aria-expanded={open}
                aria-controls={listId} aria-label={`국가 선택: ${country}`} onClick={() => setOpen(!open)}>
                <img className="design-careers__flag" src={flag(country)} alt="" width={21} height={21} />
                {country}
            </button>
            <Collapse open={open} className="design-careers__office-menu">
                <ul id={listId} role="listbox" aria-label="국가">
                    {countries.map(([name]) => <li key={name} role="option" aria-selected={name === country}>
                        <button type="button" onClick={() => {
                            setCountry(name);
                            setOpen(false);
                        }}>
                            <img className="design-careers__flag" src={flag(name)} alt="" width={21} height={21} />
                            {name}
                        </button>
                    </li>)}
                </ul>
            </Collapse>
        </div>
        <div className="design-careers__office-card" aria-live="polite">
            <p className="design-careers__office-country">
                <img className="design-careers__flag" src={flag(country)} alt="" width={21} height={21} />
                {country}
            </p>
            {offices.map(({ name, lines }) => <div key={name}>
                <h4>{name}</h4>
                <address>{lines.join("\n")}</address>
            </div>)}
        </div>
    </div>;
}

// 채용 페이지 스크롤 등장 대상 (카드 · 사진 · 사무소는 하나씩)
const careersReveal: readonly RevealTarget[] = [
    { target: ".design-careers__hero-copy", items: ":scope > *", group: true },
    { target: ".design-careers__intro > *" },
    { target: ".design-careers__band--muted .design-container > h2" },
    { target: ".design-careers__network > img" },
    { target: ".design-careers__facts", items: ":scope > li" },
    { target: ".design-company__heading" },
    { target: ".design-company__cards", items: ":scope > li" },
    { target: ".design-careers__company > *" },
    { target: ".design-careers__headquarters" },
    { target: ".design-careers__office-photos", items: ":scope > img" },
    { target: ".design-careers__office-heading" },
    { target: ".design-careers__office-list", items: ":scope > li" },
    { target: ".design-careers__office-picker" },
];

export function CareersPage() {
    const page = useRef<HTMLDivElement>(null);
    const phone = useMediaQuery("(max-width: 699px)"); // 모바일은 국가 드롭다운
    useScrollReveal(page, careersReveal);
    return <div className="design-page design-company design-careers" ref={page}>
        <PageHero src={aboutImages.careersBanner}>
            <div className="design-careers__hero-copy">
                <p>Razer 채용</p>
                <h1>{aboutCopy[11]}</h1>
                <Link className="design-careers__cta" to={careerOpeningsPath}>채용 공고 보기</Link>
            </div>
        </PageHero>
        <section className="design-careers__band">
            <div className="design-container design-careers__intro">
                <h2>
                    <span>탁월한 사람이 되세요.</span><span>저희와 함께 하세요.</span></h2>
                <p>
                    <span>Razer에서 당신은 세계에서 가장 흥미진진한 산업인 비디오 게임 산업의 최전선에 서게 될 것입니다.</span>
                    <span>게이머들이 좋아하는 게임에 더욱 가까이 다가갈 수 있도록 돕는 가장 위대한 사명을 수행하게 될 것입니다.</span></p>
            </div>
        </section>
        <section className="design-careers__band design-careers__band--muted">
            <div className="design-container">
                <h2>Razer의 글로벌 네트워크</h2>
                <div className="design-careers__network">
                    <img src={aboutImages.city} alt="" loading="lazy" />
                    <ul className="design-careers__facts">
                        {careerFacts.map((fact) => <li key={fact.label}>
                            <strong>{fact.value}</strong><span>{fact.label}</span>
                        </li>)}
                    </ul>
                </div>
            </div>
        </section>
        <div className="design-careers__band">
            <CardGrid title="Razer에서 일한다는 것" cards={careerSections} />
        </div>
        <section className="design-careers__band design-careers__band--muted">
            <div className="design-container design-careers__company">
                <h2>회사 소개</h2>
                <p>Razer는 <strong>‘게이머를 위해, 게이머에 의해’</strong>라는 사명 아래 게이밍 하드웨어, 소프트웨어, 서비스와 AI를 개발합니다. 차세대 장비 개발부터 글로벌 운영까지, 다양한 배경의 동료들과 함께 게이밍의 미래를 만들어갑니다.</p>
                <p>Razer는 미국과 싱가포르에서 <strong>Great Place to Work®</strong> 인증을 받았으며, Top Employers Institute로부터 <strong>싱가포르 최고 고용주</strong>로 인정받았습니다.</p>
                <h3>기회균등 고용주</h3>
                <p>Razer는 다양한 배경을 존중하며 모두에게 공정한 고용 기회를 제공합니다. 장애나 종교적 신념 등으로 필요한 경우 합리적인 편의를 제공합니다.</p>
            </div>
        </section>
        <section className="design-container design-careers__office">
            <h2 className="design-company__heading">Razer 오피스</h2>
            <address className="design-careers__headquarters">
                <strong>
                    <img className="design-careers__flag" src={`/icons/flags/${careerHeadquarters.flag}.svg`} alt="" width={21} height={21} />
                    {careerHeadquarters.name}
                </strong>
                <span>{careerHeadquarters.lines.join(", ")}</span>
            </address>
            <div className="design-careers__office-photos">
                <img src={aboutImages.careersOffice} alt="Razer 오피스 내부" width={828} height={539} loading="lazy" />
                <img src={aboutImages.careersTeam} alt="Razer 팀원들이 함께 작업하는 모습" width={828} height={539} loading="lazy" />
            </div>
            <h3 className="design-careers__office-heading">
                <img src="/icons/ui/location.svg" alt="" width={20} height={20} />
                국가·지역별 사무소
            </h3>
            {phone ? <CareerOfficePicker /> : <ul className="design-careers__office-list">
                {[...officesByCountry].map(([country, offices]) =>
                    <CareerOfficeGroup key={country} country={country} offices={offices} />,
                )}
            </ul>}
        </section>
    </div>;
}

// ---------- zVentures ----------
export function ZVenturesPage() {
    return <div className="design-page design-company">
        <CompanyIntro banner={aboutImages.city} title="zVENTURES" display
            lead="Razer의 기업 벤처 투자 조직"
            text="zVentures는 Razer의 기업 벤처 투자 조직으로, Razer 생태계와 함께 성장할 스타트업과 새로운 기술에 투자합니다." />
        <CardGrid title="투자 분야" cards={zventuresFocus} />
    </div>;
}

// ---------- RazerCare ----------
export function RazerCarePage() {
    return <div className="design-page design-company">
        <CompanyIntro banner={warrantyImages.hero} title="RazerCare" display
            lead="Razer 제한 보증이 끝난 뒤에도 이어지는 보호 플랜"
            text="RazerCare Essential과 RazerCare Elite, 두 가지 플랜으로 제한 보증 기간이 끝난 뒤에도 Razer 장비를 보호할 수 있습니다." />
        <section className="design-container design-company__section">
            <h2 className="design-company__heading">플랜</h2>
            <ul className="design-company__cards design-company__cards--two">
                {razerCarePlans.map((plan) => <li key={plan.name}>
                    <div className="design-company__card">
                        <h3>{plan.name}</h3>
                        <ul className="design-company__points">{plan.points.map((point) => <li key={point}>{point}</li>)}</ul>
                        <p className="design-company__window">{plan.window}</p>
                    </div>
                </li>)}
            </ul>
        </section>
        <section className="design-container design-company__section">
            <h2 className="design-company__heading">두 플랜 공통 혜택</h2>
            <ul className="design-company__chips">{razerCareBenefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
        </section>
        <section className="design-container design-company__section">
            <h2 className="design-company__heading">보장 기간</h2>
            <ul className="design-company__table">
                {razerCarePeriods.map((row) => <li key={row.product}><strong>{row.product}</strong><span>{row.period}</span></li>)}
            </ul>
        </section>
        <section className="design-container design-company__section">
            <h2 className="design-company__heading">알아 두세요</h2>
            <ul className="design-company__notes">{razerCareNotes.map((note) => <li key={note}>{note}</li>)}</ul>
            <Link className="design-about__button design-company__cta" to="/info/service/registration-warranty">등록 및 보증 안내 보기</Link>
        </section>
    </div>;
}
