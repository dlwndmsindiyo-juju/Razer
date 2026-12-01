// 회사 · 서비스 안내 페이지 내용 (예전 외부 링크를 사이트 안 페이지로)
// 지속가능성 · 채용 · zVentures · 연락처 · RazerCare
// 출처: razer.com/go-green · careers.razer.com · razer.com/razercare 구성을 한국어로 정리

export type InfoCard = { title: string; text: string; to?: string };

// ---------- 지속가능성 (/info/company/sustainability) ----------
export const sustainabilityPillars: InfoCard[] = [
    { title: "Green Organization", text: "사무실과 일하는 방식부터 더 친환경적으로 바꾸고, 그 실천을 꾸준히 개선해 나갑니다." },
    { title: "Green Products", text: "제품 설계 · 생산 · 배송 전 과정에서 환경에 주는 영향을 줄이는 지속 가능한 방식을 찾습니다." },
    { title: "Green Community", text: "마스코트 Sneki Snek과 함께 커뮤니티와 파트너사에 친환경적인 생각을 퍼뜨립니다." },
    { title: "Green Investments", text: "환경과 지속가능성 분야의 스타트업을 지원하고 투자합니다.", to: "/info/company/zventures" },
];
export const sustainabilityNote =
    "Razer는 홍콩증권거래소의 ESG 가이드라인을 따르고 있으며, 이를 최소한의 기준으로 삼아 그 이상을 목표로 합니다.";

// ---------- 채용 (/info/company/careers) ----------
export const careerSections: InfoCard[] = [
    { title: "최고 수준의 게이밍", text: "끊임없이 진화하는 게임 방식에는 진화하는 소프트웨어와 하드웨어가 필요합니다. 바로 그 점에서 Razer가 중요한 역할을 합니다. 저희는 혁신적이고 최첨단 제품과 서비스를 설계하여 게이머들이 최고의 엔터테인먼트 경험을 누릴 수 있도록 끊임없이 앞서 나가고 있습니다. 모든 엔터테인먼트가 융합되는 시대에 게임은 머지않아 우리 삶의 필수적인 부분이 될 것입니다." },
    { title: "훌륭한 팀에 합류하세요", text: "전 세계 15개 지사와 3개 연구 개발 연구소를 보유한 저희 회사에서 시간대와 지리적 경계를 초월하는 글로벌 팀의 일원이 되어보세요. 투명성과 협업을 중시하는 환경에서 일하는 즐거움을 누릴 수 있습니다. 무엇보다 저희는 일과 삶의 균형을 똑같이 중요하게 생각합니다." },
    { title: "게이머를 위해, 게이머에 의해™", text: "Razer는 게이머들로 이루어진 회사입니다. 게이머들은 팀워크를 중시하고, 뛰어난 문제 해결 능력을 갖추고 있으며, 레이드 보스를 물리치든 제품을 출시하든 목표를 달성하기 위해 끈질기게 노력하기 때문에 Razer는 최고의 성과를 낼 수 있습니다. 진정한 도전을 항상 즐겨왔다면, 지금이 바로 기회입니다. Razer에 합류하세요!" },
];
export const careerFacts = [
    { value: "15", label: "전 세계 오피스" },
    { value: "3", label: "R&D 연구소" },
];
export const careerHeadquarters = { flag: "us", name: "미국 본사", lines: ["9 Pasteur", "Irvine, CA 92618", "미국"] };
export const careerOffices = [
    { flag: "br", country: "브라질", name: "브라질 사무소", lines: ["브라질 상파울루, 플로리다 거리 1703번지 5층", "우편번호 04565-001"] },
    { flag: "de", country: "독일", name: "유럽 사무소 · 독일 함부르크", lines: ["Razer (Europe) GmbH", "Alter Teichweg 25", "22081 Hamburg", "Germany"] },
    { flag: "nl", country: "네덜란드", name: "네덜란드 · 암스테르담", lines: ["Razer Europe / Razer GmbH", "Office 1.11, Signature Strawinskyhuis", "Strawinskylaan 6", "1077 XZ, Amsterdam, 네덜란드"] },
    { flag: "tr", country: "터키", name: "터키 · 이스탄불", lines: ["바르바로스 마. Begonya Sok No:1/2", "Ataşehir / Istanbul, Türkiye 34746"] },
    { flag: "sg", country: "싱가포르", name: "아시아 태평양 본사 · 싱가포르", lines: ["Razer SEA 본사", "1 one-north Crescent, #02-01", "싱가포르 138538"] },
    { flag: "cn", country: "중국", name: "중국 · 상하이", lines: ["중국 상하이 푸둥 신구 둥위로 255번길 4번지", "뉴 번드 세계무역센터(1단계) A동 16층", "우편번호 200126"] },
    { flag: "cn", country: "중국", name: "중국 · 청두", lines: ["중국 청두시 하이테크 지구 톈런로 388번지", "캐피타몰 톈푸 사무소 1402/03/04호", "우편번호 610094"] },
    { flag: "cn", country: "중국", name: "중국 · 선전", lines: ["중국 선전시 커지 남로 하이테크 산업 단지", "비전 선전 비즈니스 파크 2동 1단계 동관 3층", "우편번호 518057"] },
    { flag: "hk", country: "홍콩", name: "홍콩 · 코즈웨이베이", lines: ["홍콩 코즈웨이베이", "캐논 스트리트 1번지 1층 A호점 및 D호점"] },
    { flag: "tw", country: "대만", name: "대만 · 타이베이 민성동로", lines: ["4층 69, 71, 초 3", "Minsheng E. Rd.", "중산구, 타이베이시 10478"] },
    { flag: "tw", country: "대만", name: "대만 · 타이베이 충칭남로", lines: ["타이베이시 중산구 충칭남로 1단지 83호 6층", "우편번호 100"] },
    { flag: "kr", country: "대한민국", name: "대한민국 · 서울", lines: ["대한민국 서울특별시 영등포구 국제금융로 10", "원 IFC 5층"] },
    { flag: "jp", country: "일본", name: "일본 · 도쿄", lines: ["(우) 160-0022 도쿄도 신주쿠구 신주쿠 4-1-6", "JR 신주쿠 미라이나 타워 18층"] },
    { flag: "my", country: "말레이시아", name: "말레이시아 · 쿠알라룸푸르", lines: ["35-2, Level 35, Vertical Corporate Tower B", "Avenue 10, Bangsar South", "No. 8, Jalan Kerinchi", "59200 Kuala Lumpur, Malaysia"] },
    { flag: "my", country: "말레이시아", name: "말레이시아 · 샤알람", lines: ["J-39-1, Block J, Persiaran Multimedia", "i-City, Shah Alam", "40000 Selangor, Malaysia"] },
    { flag: "id", country: "인도네시아", name: "인도네시아 · 자카르타", lines: ["Kantorkuu 공동 작업 및 사무실 공간", "Agro Plaza, 1층", "Jl. HR Rasuna Said, Blok X2 No. 1", "Setiabudi, Jakarta 12950, 인도네시아"] },
    { flag: "ph", country: "필리핀", name: "필리핀 · 타기그", lines: ["필리핀 타기그시 맥킨리힐 맥킨리 타운센터", "캠퍼스 애비뉴 1030번지 상업산업광장", "건물 4층 C동 및 D동 414호"] },
    { flag: "th", country: "태국", name: "태국 · 방콕", lines: ["950/136, Royal River Place, Soi Rama 3", "38, Rama 3 Road", "Bangphongphang, Yannawa, 방콕, 태국 10120"] },
];
export const careersPath = "/info/company/careers";
export const careerOpeningsPath = `${careersPath}/openings`;

// ---------- 연락처 (/info/company/contact) ----------
export const contactChannels: InfoCard[] = [
    { title: "1 : 1 문의", text: "주문 · 배송 · 제품 문의를 남겨 주시면 답변해 드립니다.", to: "/info/service/faq?topic=contact" },
    { title: "주문 조회", text: "주문 상태와 배송 현황을 마이페이지에서 확인하세요.", to: "/mypage?tab=orders" },
    { title: "등록 및 보증", text: "제품을 등록하고 보증 기간과 청구 방법을 확인하세요.", to: "/info/service/registration-warranty" },
    { title: "자주 묻는 질문", text: "자주 묻는 질문에서 빠르게 답을 찾아보세요.", to: "/info/service/faq" },
    { title: "교환 및 환불", text: "교환 · 반품 · 환불 기준과 절차를 안내합니다.", to: "/info/service/faq?topic=returns" },
    { title: "지원", text: "Razer Store 이용에 필요한 지원 메뉴를 모았습니다.", to: "/info/service/support" },
];

// ---------- zVentures (/info/company/zventures) ----------
export const zventuresFocus: InfoCard[] = [
    { title: "게이밍 · e스포츠", text: "Razer 생태계와 함께 성장할 게임 · e스포츠 분야의 스타트업을 찾습니다." },
    { title: "새로운 기술", text: "하드웨어 · 소프트웨어 · 서비스 전반의 새로운 기술에 투자합니다." },
    { title: "지속가능성", text: "환경과 지속가능성 분야의 스타트업 투자로 #GoGreenWithRazer를 함께 실천합니다.", to: "/info/company/sustainability" },
];

// ---------- RazerCare (/info/service/razercare) ----------
export const razerCarePlans = [
    {
        name: "RazerCare Essential",
        points: ["기계적 · 전기적 고장 보장", "구매 첫날부터 전원 서지 보호", "자동 등록 · 24시간 청구 지원"],
        window: "제품 구매 후 11개월 이내 가입",
    },
    {
        name: "RazerCare Elite",
        points: ["Essential의 모든 보장", "구매 첫날부터 사고로 인한 손상 보장 (떨어뜨림 · 액체 쏟음 · 충돌)"],
        window: "제품 구매 후 15일 이내 가입",
    },
];
export const razerCareBenefits = [
    "자기부담금 0원",
    "수리 시 왕복 배송 무료",
    "Razer 공인 서비스 센터에서 수리",
    "주변기기는 새 제품으로 교체",
    "새 소유자에게 무료로 양도 가능",
];
export const razerCarePeriods = [
    { product: "노트북 · eGPU", period: "기본 보증 + 2년 연장 (총 3년)" },
    { product: "헤드셋 · 키보드 · 마우스 · 컨트롤러", period: "기본 보증 + 1년 연장 (총 3년)" },
];
export const razerCareNotes = [
    "전원 서지 보호(두 플랜)와 사고 손상 보장(Elite)은 구매 첫날부터, 나머지 보장은 제조사 보증이 끝난 뒤부터 시작됩니다.",
    "제품을 산 뒤 늦게 가입하면 사고 손상 · 전원 서지 청구에 30일 대기 기간이 있습니다.",
    "청구 횟수 제한은 없지만, 총 보상액은 기기 구매 금액까지입니다.",
    "현재 미국(속령 제외) · 캐나다 · 싱가포르 · 홍콩에서 Razer.com으로 구매한 제품만 가입할 수 있습니다.",
];
