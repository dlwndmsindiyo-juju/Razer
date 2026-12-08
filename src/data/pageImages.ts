// 페이지별 이미지 경로 (파일은 public/images/<페이지 폴더>/ 에 있음)
const img = (path: string) => "/images/" + path;
const pad = (number: number) => String(number).padStart(2, "0");
// 공용 아이콘 (public/icons/ui · 24 x 24 · 흰색 선 1.75) · 검정이 필요한 곳은 CSS filter: brightness(0)
const ui = (name: string) => "/icons/ui/" + name + ".svg";

// ---------- 공용 (여러 페이지에서 같이 씀) ----------
export const commonImages = {
    railLeft: ui("chevron-left"), // 상품 목록 좌우 화살표 (구매 방법 · 결제 · 주문 완료)
    railRight: ui("chevron-right"),
    explore: img("common/explore.svg"), // 카드 EXPLORE 화살표
};

// ---------- 제품 > 구매 방법 ----------
export const buyingGuideImages = {
    affiliate: img("buying-guide/affiliate.webp"),
    education: img("buying-guide/education.webp"),
    partner: img("buying-guide/partner.webp"),
};

// ---------- 제품 > Razer 굿즈 ----------
export const exclusiveImages = {
    hero: img("exclusive/hero-desktop.webp"),
    heroMobile: img("exclusive/hero-mobile.webp"),
    explore: img("exclusive/explore-primary.svg"),
    collabs: {
        honkai: img("exclusive/collab-honkai.webp"),
        evangelion: img("exclusive/collab-evangelion.webp"),
        pompompurin: img("exclusive/collab-pompompurin.webp"),
        wuthering: img("exclusive/collab-wuthering-waves.webp"),
        blackpink: img("exclusive/collab-blackpink.webp"),
    },
};

// ---------- 제품 > Razer 멤버십 ----------
export const membershipImages = {
    hero: img("membership/tier-hero.png"),
    heroCompact: img("membership/tier-hero-compact.webp"),
    info: ui("info"),
};

// ---------- 프로모션 > 제품 기술 (패널 이미지는 technologyData 에) ----------
export const technologyImages = {
    icons: {
        mouse: ui("mouse"),
        keyboard: ui("keyboard"),
        headset: ui("headset"),
        speaker: img("technology/icon-speaker.svg"),
    },
};
export const technologyImage = (file: string) => img("technology/" + file);

// ---------- 프로모션 > e스포츠 ----------
export const esportsImages = {
    hero: img("esports/team-hero.webp"),
    player: img("esports/team-player.webp"),
    iconTrophy: img("esports/icon-trophy.svg"),
    iconAim: img("esports/icon-aim.svg"),
    galleryLeft: ui("chevron-left"),
    galleryRight: ui("chevron-right"),
    eventPhoto: (event: string, number: number) => img("esports/events/" + event + "/" + pad(number) + ".webp"),
    nikoHero: img("esports/niko/hero.webp"),
    nikoHeroMobile: img("esports/niko/hero-mobile.webp"),
    teamLogo: (number: number) => img("esports/team-logo-" + pad(number) + ".webp"), // 1 ~ 22
};

// ---------- 서비스 > FAQ ----------
export const faqImages = {
    plus: img("faq/plus.svg"),
    plusWhite: img("faq/plus-white.svg"), // 모바일 · 태블릿 푸터
    search: ui("search"),
};

// ---------- 서비스 > 등록 및 보증 ----------
export const warrantyImages = {
    hero: img("warranty/hero.webp"),
    plus: img("warranty/plus.svg"),
    benefits: [
        img("warranty/benefit-resources.svg"),
        img("warranty/benefit-support.svg"),
        img("warranty/benefit-updates.svg"),
        img("warranty/benefit-feedback.svg"),
    ],
};

// ---------- 서비스 > 지원 ----------
export const supportImages = {
    arrow: ui("arrow-right"),
};

// ---------- 회사 > Razer 소개 ----------
export const aboutImages = {
    heroVideo: "/videos/about/razer-hero.mp4", // 히어로 영상 (소리 없음 · 10초 반복)
    heroPoster: img("about/hero-poster.webp"), // 영상 2초 장면 (불러오기 전 · 동작 줄이기 설정)
    city: img("about/razer-city.webp"),
    chromaBanner: img("about/chroma-banner.webp"),
    milestones2023: img("about/milestones-2023.webp"),
    // 연도별 주요 성과 사진 (그 해 내용에 맞는 사진 · 제품 사진 대신 사용)
    milestoneEvents: {
        2022: { src: img("about/milestones-2022.webp"), alt: "RazerCon 무대 앞에서 환호하는 게이머와 코스플레이어" },
        2021: { src: img("about/milestones-2021.webp"), alt: "손바닥 위 새싹 · #GoGreenWithRazer" },
        2020: { src: img("about/milestones-2020.webp"), alt: "Razer 커뮤니티 행사 무대" },
        2019: { src: img("about/milestones-2019.webp"), alt: "초록 빛줄기 속 Razer Blade 노트북" },
        2018: { src: img("about/milestones-2018.webp"), alt: "마우스 디자인 스케치" },
        2017: { src: img("about/milestones-2017.webp"), alt: "Chroma 조명으로 꾸민 Razer 게이밍 데스크" },
        2016: { src: img("about/milestones-2016.webp"), alt: "zVentures 발표 무대" },
        2015: { src: img("about/milestones-2015.webp"), alt: "Razer Creator Program 헤드셋 · 의자 · 웹캠 · 마이크" },
        2014: { src: img("about/milestones-2014.webp"), alt: "컨트롤러를 조립하는 손" },
        2013: { src: img("about/milestones-2013.webp"), alt: "Razer Training Lab" },
        2012: { src: img("about/milestones-2012.webp"), alt: "Razer Blade 게이밍 노트북" },
        2011: { src: img("about/milestones-2011.webp"), alt: "Razer 오피스 작업 공간" },
        2010: { src: img("about/milestones-2010.webp"), alt: "Razer 본사 건물" },
        2009: { src: img("about/milestones-2009.webp"), alt: "마우스 · 마우스 패드가 놓인 책상" },
        2008: { src: img("about/milestones-2008.webp"), alt: "네온 도시와 Razer 로고" },
        2007: { src: img("about/milestones-2007.webp"), alt: "Razer 키보드 · 마우스 · 헤드셋으로 꾸민 게이밍 책상" },
        2006: { src: img("about/milestones-2006.webp"), alt: "푸른 숲" },
        2005: { src: img("about/milestones-2005.webp"), alt: "Razer 20주년 엠블럼 (2005-2025)" },
    } as Partial<Record<number, { src: string; alt: string }>>,
    sustainabilityBanner: img("about/sustainability-banner.webp"),
    careersBanner: img("about/careers-banner.webp"),
    careersOffice: img("about/careers-office.webp"),
    careersTeam: img("about/careers-team.webp"),
    awards: {
        pc: img("about/awards-service-background.webp"),
        console: img("about/awards-console.webp"),
        mobile: img("about/awards-mobile.webp"),
        lifestyle: img("about/awards-lifestyle.webp"),
        service: img("about/awards-service.webp"),
    },
    leaders: {
        minLiangTan: img("about/leadership-min-liang-tan.webp"),
        chongNengTan: img("about/leadership-chong-neng-tan.webp"),
        khengJooKhaw: img("about/leadership-kheng-joo-khaw.webp"),
        chooWeiPin: img("about/leadership-choo-wei-pin.webp"),
        liMengLee: img("about/leadership-li-meng-lee.webp"),
    },
};

// ---------- 결제 ----------
export const paymentImages = {
    addCard: img("payment/add-card.svg"),
    installmentChevron: ui("chevron-down"),
};

// ---------- 주문 완료 ----------
export const orderCompleteImages = {
    mascot: img("order-complete/sneki-snek.png"),
};

// ---------- 비밀번호 찾기 ----------
export const passwordResetImages = {
    // 초록 체크 · 안내 아이콘 (시안 · public/images/password-reset)
    check: img("password-reset/check.svg"),
    info: img("password-reset/info.svg"),
};

// ---------- 커스터마이징 · 모바일 미지원 안내 (스네키 130 x 130) ----------
export const customizeImages = {
    unavailable: img("customize/sneki-snek-plushie.webp"),
};
