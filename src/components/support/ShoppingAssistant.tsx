import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, matchPath, useLocation } from "react-router-dom";
import { getProductById, getProductsByCategory } from "../../data/productData";
import { useAuthStore } from "../../store/useAuthStore";
import type { Product } from "../../types/product";
import "../../style/ShoppingAssistant.scss";

const supportPath = "/info/service/support";
const faqPath = "/info/service/faq";
const ordersPath = "/mypage?tab=orders";

const warrantyPath = "/info/service/registration-warranty";
const historyKey = "razer-shopping-assistant-history";

const replies = {
    product: ["제품 문의", "제품에 대해 궁금하신 내용을 선택해 주세요."],
    technical: ["제품 기술문의", "연결, 설치 또는 사용 중 문제가 있다면 제품 모델명과 증상을 확인해 주세요. 전문가의 도움이 필요하면 Razer 고객지원에서 제품별 안내를 받을 수 있어요."],
    compatibility: ["호환성 확인", "현재 보고 있는 모델의 지원 플랫폼과 연결 방식을 확인해 주세요."],
    compare: ["다른 모델과 비교", "비교할 모델을 선택해 주세요."],
    delivery: ["배송 문의", "배송 상태, 배송비 또는 도착 예정일 중 어떤 내용이 궁금하신가요?"],
    tracking: ["배송 조회", "발송된 주문은 주문 내역에서 선택한 뒤 배송 조회를 열어 확인할 수 있어요."],
    estimate: ["배송비·도착 예정일", "배송비와 선택할 수 있는 배송 방법은 주문 금액과 배송지에 따라 달라요. 결제 화면에서 주문에 적용되는 비용을 확인할 수 있어요."],
    returns: ["교환·반품", "구매처와 상품에 따라 적용 조건이 달라요. 확인하고 싶은 항목을 선택해 주세요."],
    eligibility: ["교환·반품 조건", "구매처, 상품 종류, 수령일에 따라 조건이 달라요. 접수 전에 해당 상품의 반품 조건을 확인해 주세요."],
    returnRequest: ["반품 접수 방법", "반품하려는 주문을 준비하고, 발송 전에 고객지원에서 접수 절차를 확인해 주세요."],
    refund: ["환불 진행 안내", "환불은 반품 센터에서 상품을 받은 뒤 처리돼요. 처리 일정과 기존 결제 수단으로 환불되는 데 걸리는 시간은 FAQ에서 확인할 수 있어요."],
    warranty: ["AS·보증", "제품 등록, 보증 확인, 수리 지원 중 필요한 항목을 선택해 주세요."],
    registration: ["제품 등록·보증 확인", "제품 등록 방법과 제품군별 보증 범위를 확인할 수 있어요. 제품 일련번호와 구매 증빙을 준비해 주세요."],
    repair: ["AS·수리 문의", "문제가 발생한 제품의 모델명과 증상, 구매 증빙을 준비한 뒤 고객지원에 문의해 주세요."],
    other: ["기타 문의", "상담원 연결 안내를 받을 휴대폰 번호와 문의 내용을 남겨주세요."],
    agent: ["상담원 연결", "연락처와 문의 내용을 남겨주시면 상담원 연결을 요청할 수 있어요."],
    home: ["처음으로", "어떤 문의를 도와드릴까요?"],
    submitted: ["", "문의를 접수했어요. 상담원이 연결되면 입력하신 휴대폰 번호로 안내 문자를 드려요."],
} as const;

type Topic = keyof typeof replies;
type Turn = { topic: Topic; productId?: number };
type InquiryTopic = "other" | "agent";

const mainTopics: Topic[] = ["product", "delivery", "returns", "warranty", "other"];
const nextTopics: Partial<Record<Topic, Topic[]>> = {
    delivery: ["tracking", "estimate", "agent"],
    returns: ["eligibility", "returnRequest", "refund", "agent"],
    warranty: ["registration", "repair", "agent"],
    technical: ["compatibility", "agent"],
};

const supportLinks: Partial<Record<Topic, [string, string]>> = {
    technical: [supportPath, "Razer 고객지원 보기"],
    compatibility: [supportPath, "고객지원 보기"],
    tracking: [faqPath + "?topic=questions&open=shipping-tracking", "배송 조회 FAQ"],
    estimate: [faqPath + "?topic=questions&open=shipping-estimate", "배송비·도착 예정일 FAQ"],
    eligibility: [faqPath + "?topic=returns&open=returns-eligibility", "교환·반품 조건 보기"],
    returnRequest: [faqPath + "?topic=returns&open=returns-request", "반품 접수 방법 보기"],
    refund: [faqPath + "?topic=returns&open=returns-refund", "환불 안내 보기"],
    registration: [warrantyPath, "제품 등록·보증 안내"],
    repair: [supportPath, "고객지원 보기"],
};

const isInquiry = (topic: Topic | undefined): topic is InquiryTopic => topic === "other" || topic === "agent";

function readHistory(): Turn[] {
    try {
        const entries: unknown = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
        return Array.isArray(entries)
            ? entries.filter((entry): entry is Turn => typeof entry?.topic === "string" && Object.hasOwn(replies, entry.topic))
            : [];
    } catch {
        return [];
    }
}
function OtherInquiry({ onAccepted }: { onAccepted: () => void }) {
    const requestId = useRef<string>(null);
    const inFlight = useRef<AbortController>(null);
    const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
    useEffect(() => () => inFlight.current?.abort(), []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (inFlight.current) return;
        const controller = new AbortController();
        inFlight.current = controller;
        const form = new FormData(event.currentTarget);
        const server = import.meta.env.VITE_SUPPORT_SERVER_URL ??
            window.location.origin;
        setStatus("sending");
        try {
            requestId.current ??= globalThis.crypto.randomUUID();
            const response = await fetch(new URL("/api/support/inquiries", server), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    requestId: requestId.current,
                    name: form.get("name"),
                    phone: form.get("phone"),
                    message: form.get("message"),
                    consent: form.has("consent"),
                }),
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
            });
            if (!response.ok || (await response.json()).accepted !== true) throw new Error();
            if (!controller.signal.aborted) onAccepted();
        } catch {
            if (!controller.signal.aborted) setStatus("error");
        } finally {
            inFlight.current = null;
        }
    }

    return <form className="shopping-assistant__form" onSubmit={submit}
        onChange={() => { requestId.current = null; }}>
        <fieldset disabled={status === "sending"}>
            <label>이름<input name="name" autoComplete="name" maxLength={60} required /></label>
            <label>휴대폰 번호<input name="phone" type="tel" autoComplete="tel-national"
                pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}" placeholder="010-1234-5678" required /></label>
            <label>문의 내용<textarea name="message" rows={3} maxLength={1000} required /></label>
            <label className="shopping-assistant__consent">
                <input name="consent" type="checkbox" required />
                <span>문의 처리와 문자 안내를 위한 이름·휴대폰 번호·문의 내용 수집에 동의합니다.</span>
            </label>
            <Link to={faqPath + "?topic=privacy"} target="_blank" rel="noopener noreferrer">개인정보 처리방침</Link>
            <button type="submit">{status === "sending" ? "접수 중…" : "문의 남기기"}</button>
        </fieldset>
        {status === "error" && <p className="shopping-assistant__form-error" role="alert">
            문의를 접수하지 못했어요. 잠시 후 다시 시도해 주세요.
        </p>}
    </form>;
}

function findSpec(product: Product, pattern: RegExp, includeFilters = false) {
    const groups = [
        ...(product.technicalSpecifications ?? []),
        ...(includeFilters ? product.filters ?? [] : []),
    ];
    return [...new Set(groups.flatMap(({ features }) =>
        features.filter(({ label }) => pattern.test(label)).flatMap(({ values, unit }) =>
            values.filter(Boolean).map((value) => unit ? value + " " + unit : value),
        ),
    ))].join(" · ").replace(/,\s*·/g, ",");
}

const connection = (product: Product) =>
    findSpec(product, /^(연결 방식|연결성|Connectivity)$/i) || product.specs?.connectionDetails?.join(" · ");
const platform = (product: Product) =>
    findSpec(product, /^(플랫폼|지원 플랫폼|Platform)$/i, true);
const requirements = (product: Product) =>
    findSpec(product, /^(시스템\s*요구\s*사항|System Requirements|호환성|Compatibility)$/i);

function ProductComparison({ product }: { product: Product }) {
    const models = new Map<string, Product>();
    for (const candidate of getProductsByCategory(product.category)) {
        if (candidate.category !== product.category || candidate.id === product.id ||
            (product.series && candidate.series === product.series) || candidate.title === product.title) continue;
        const key = candidate.series ?? candidate.title;
        if (!models.has(key)) models.set(key, candidate);
    }
    const candidates = [...models.values()];
    const [selectedId, setSelectedId] = useState(candidates[0]?.id);
    const selected = candidates.find(({ id }) => id === selectedId);
    if (!selected) return <p>이 카테고리에서 비교할 다른 모델을 찾을 수 없어요.</p>;

    return <>
        <label className="shopping-assistant__select">
            비교할 모델
            <select value={selectedId} onChange={(event) => setSelectedId(Number(event.target.value))}>
                {candidates.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
            </select>
        </label>
        <div className="shopping-assistant__comparison">
            {[product, selected].map((model) => <section key={model.id}>
                <h4>{model.title}</h4>
                <ul>
                    <li>가격 · {model.price == null ? "상세에서 확인" : model.price.toLocaleString("ko-KR") + "원"}</li>
                    <li>연결 · {connection(model) || "정보 없음"}</li>
                    <li>플랫폼 · {platform(model) || "정보 없음"}</li>
                    {model.specs?.weight != null && <li>무게 · {model.specs.weight} g</li>}
                    {!!model.specs?.switches?.length && <li>스위치 · {model.specs.switches.join(" · ")}</li>}
                </ul>
                {model.id !== product.id && <Link to={`/products/${model.category}/${model.id}`}>상품 상세 보기</Link>}
            </section>)}
        </div>
    </>;
}

function AssistantReply({ turn, userSignedIn }: { turn: Turn; userSignedIn: boolean }) {
    const { topic, productId } = turn;
    const product = productId === undefined ? undefined : getProductById(productId);
    const link = supportLinks[topic];
    const specs = topic === "compatibility" && product ? [
        ["지원 플랫폼", platform(product)],
        ["연결 방식", connection(product)],
        ["호환 조건", requirements(product)],
    ].filter(([, value]) => value) : [];

    return <>
        <p>{topic === "compatibility" && !specs.length
            ? "확인할 제품의 모델명과 사용 기기를 준비해 Razer 고객지원에 문의해 주세요."
            : replies[topic][1]}</p>
        {specs.length > 0 && <ul>{specs.map(([label, value]) =>
            <li key={label}><strong>{label}</strong> · {value}</li>,
        )}</ul>}
        {topic === "compare" && product && <ProductComparison product={product} />}
        {topic === "tracking" && <Link to={userSignedIn ? ordersPath : "/login"}
            state={userSignedIn ? undefined : { from: ordersPath }}>
            {userSignedIn ? "주문 내역 보기" : "로그인하고 주문 확인"}
        </Link>}
        {link && <Link to={link[0]}>{link[1]}</Link>}
    </>;
}

function AssistantPanel({ product }: { product?: Product }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const launcher = useRef<HTMLButtonElement>(null);
    const latest = useRef<HTMLDivElement>(null);
    const user = useAuthStore((state) => state.user);
    const location = useLocation();
    const [history, setHistory] = useState(readHistory);
    const [opened, setOpened] = useState(false);
    const current = history.at(-1)?.topic;
    const inMenu = !current || current === "home";
    const options = inMenu ? mainTopics : [
        ...(current === "product"
            ? ["technical", ...(product ? ["compatibility", "compare"] : []), "agent"] as Topic[]
            : nextTopics[current]?.filter((topic) => topic !== "compatibility" || product) ?? []),
        "home" as const,
    ];

    useEffect(() => {
        if (!opened || !history.length) return;
        latest.current?.focus({ preventScroll: true });
        latest.current?.scrollIntoView({ block: "nearest" });
    }, [history, opened]);

    function updateHistory(next: Turn[]) {
        setHistory(next);
        try {
            if (next.length) localStorage.setItem(historyKey, JSON.stringify(next));
            else localStorage.removeItem(historyKey);
        } catch {
            // Storage can be disabled. The open chat still retains its history in memory.
        }
    }

    function choose(topic: Topic) {
        updateHistory([...history, { topic, productId: product?.id }]);
    }

    return <>
        <button ref={launcher} type="button" className="shopping-assistant__launcher" aria-haspopup="dialog"
            aria-label={product ? "상품 도움말" : "채팅 도움말"}
            aria-expanded={opened}
            onClick={() => { dialog.current?.showModal(); setOpened(true); }}>
            <img className="shopping-assistant__icon" src="/icons/chat-icon.svg"
                width="150" height="130" alt="" />
            <span className="shopping-assistant__hint" aria-hidden="true">무엇을 도와드릴까요?</span>
        </button>
        <dialog ref={dialog} className="shopping-assistant" aria-labelledby="shopping-assistant-title"
            onClose={() => { setOpened(false); launcher.current?.focus({ preventScroll: true }); }}>
            <header className="shopping-assistant__header">
                <img src="/icons/logo.svg" alt="" />
                <h2 id="shopping-assistant-title">RAZER</h2>
                {history.length > 0 && <button className="shopping-assistant__end" type="button"
                    onClick={() => { updateHistory([]); dialog.current?.close(); }}>상담 종료</button>}
                <button type="button" aria-label="도움말 닫기" onClick={() => dialog.current?.close()}>×</button>
            </header>
            <div className="shopping-assistant__body">
                <p className="shopping-assistant__notice">
                    <img src="/icons/notice-chat.svg" alt="" width="14" height="14" />
                    <span>주문과 배송, 제품 사용에 관한 도움을 받을 수 있어요.</span>
                </p>
                <div className="shopping-assistant__intro">
                    <p>안녕하세요, Razer입니다. <span className="text-line">무엇을 도와드릴까요?</span></p>
                    {!user && <div>
                        <p>로그인하면 내 주문을 확인할 수 있어요.</p>
                        <Link to="/login" state={{ from: location.pathname + location.search }}>로그인</Link>
                    </div>}
                </div>
                {history.map((turn, index) => {
                    const last = index === history.length - 1;
                    const label = replies[turn.topic][0];
                    return <div className="shopping-assistant__turn" key={index}
                        ref={last ? latest : undefined} tabIndex={last ? -1 : undefined}>
                        {label && <p className="shopping-assistant__message">{label}</p>}
                        <section className="shopping-assistant__answer" aria-label="Razer 답변">
                            <div className="shopping-assistant__sender"><img src="/icons/logo.svg" alt="" /> Razer</div>
                            <AssistantReply turn={turn} userSignedIn={!!user} />
                            {last && isInquiry(turn.topic) && <OtherInquiry onAccepted={() => choose("submitted")} />}
                        </section>
                    </div>;
                })}
                <div className="shopping-assistant__topics" aria-label="도움말 주제" role="group">
                    {options.map((topic) =>
                        <button key={topic} type="button" onClick={() => choose(topic)}>{replies[topic][0]}</button>,
                    )}
                </div>
            </div>
        </dialog>
    </>;
}
export function ShoppingAssistant() {
    const location = useLocation();
    const match = matchPath("/products/:category/:productId", location.pathname);
    const productId = match?.params.productId ?? "";
    const product = /^\d+$/.test(productId) ? getProductById(Number(productId)) : undefined;
    const currentProduct = product?.category === match?.params.category ? product : undefined;
    return <AssistantPanel key={location.key} product={currentProduct} />;
}

