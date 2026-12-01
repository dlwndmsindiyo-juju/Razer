import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { getProductById } from "../../data/productData";
import { choiceGallery, choiceImage, customCartId, getCustomPath, type CustomChoice, type CustomConfig } from "../../data/customData";
import { useCartStore } from "../../store/useCartStore";
import type { Product } from "../../types/product";

// =========================================================
// 마우스 · 마우스 패드 커스터마이징 (Razer Customs)
// 키보드 커스텀 화면(.keyboard-customize)과 같은 틀: 상품 상세 링크 · 제목 → 미리보기 (오른쪽 위 커스텀하기 → 제품 필터 창)
// → 아래 줄 보기 각도 · 초기화 · 가격 · 장바구니 담기
// 마우스 전용 부분만 .custom-studio__* (style/ProductCustomize.scss) · 태블릿 · 모바일은 style/mobile.scss product-customize
// =========================================================

type TabId = "color" | "shell" | "size" | "design" | "info";

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const views = [
    { index: 0, label: "기본 각도" },
    { index: 1, label: "상단" },
    { index: 2, label: "측면" },
];

// 선택 줄 (사진 · 이름 · 덧말 · 선택 점)
function ChoiceRow({ choice, image, selected, extra, onSelect }: {
    choice: CustomChoice; image: string; selected: boolean; extra?: string; onSelect: () => void;
}) {
    return (
        <li>
            <button type="button" className="custom-studio__row" aria-pressed={selected} onClick={onSelect}>
                <span className="custom-studio__thumb">{image && <img src={image} alt="" />}</span>
                <span className="custom-studio__row-text">
                    <strong>{choice.label}</strong>
                    {(choice.note || extra) && <small>{[choice.note, extra].filter(Boolean).join(" · ")}</small>}
                </span>
                <span className="custom-studio__dot" aria-hidden="true" />
            </button>
        </li>
    );
}

// 디자인 칸 (사진 위 · 이름 아래 · 3개씩)
function ChoiceTile({ choice, image, selected, onSelect }: {
    choice: CustomChoice; image: string; selected: boolean; onSelect: () => void;
}) {
    return (
        <li>
            <button type="button" className="custom-studio__tile" aria-pressed={selected} onClick={onSelect}>
                <span className="custom-studio__tile-img">{image ? <img src={image} alt="" /> : choice.label}</span>
                <span>{choice.label}</span>
            </button>
        </li>
    );
}

export function CustomStudio({ product, config }: { product: Product; config: CustomConfig }) {
    const addCustomItem = useCartStore((state) => state.addCustomItem);
    const isMouse = config.kind === "mouse";

    // 처음 선택: 들어온 상품의 색상 / 사이즈
    const initialColor = isMouse ? config.colors.find((c) => c.productId === product.id) ?? config.colors[0] : undefined;
    const initialSize = !isMouse ? config.sizes.find((s) => s.productId === product.id) ?? config.sizes[0] : undefined;
    const [color, setColor] = useState(initialColor);
    const [shell, setShell] = useState<CustomChoice | undefined>(undefined); // 탑 쉘은 선택 (추가 안 함 가능)
    const [size, setSize] = useState(initialSize);
    const [design, setDesign] = useState(!isMouse ? config.designs[0] : undefined);
    const [tab, setTab] = useState<TabId>(isMouse ? "color" : "size");
    const [panelOpen, setPanelOpen] = useState(false); // 키보드처럼 처음엔 닫힘
    const [view, setView] = useState(0);
    const [toast, setToast] = useState("");

    // 알림 (2.5초 뒤 사라짐)
    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(""), 2500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const tabs: { id: TabId; label: string; icon: string }[] = isMouse
        ? [
            { id: "color", label: "색상", icon: "color" },
            { id: "shell", label: "탑 쉘", icon: "mouse" },
            { id: "info", label: "정보", icon: "info" },
        ]
        : [
            { id: "size", label: "사이즈", icon: "fullscreen" },
            { id: "design", label: "디자인", icon: "color" },
            { id: "info", label: "정보", icon: "info" },
        ];

    // 블랙(기본) 디자인은 고른 사이즈의 상품 사진
    const designChoice = design && size && design.key === "black" ? { ...design, productId: size.productId } : design;
    // 미리보기 사진: 마우스는 탑 쉘을 고르면 탑 쉘 디자인 · 아니면 본체 색상 / 패드는 디자인
    const previewChoice = isMouse ? shell ?? color : designChoice;
    const gallery = useMemo(() => (previewChoice ? choiceGallery(previewChoice) : []), [previewChoice]);
    const viewList = views.filter((item) => item.index < gallery.length);
    const image = gallery[Math.min(view, gallery.length - 1)] ?? product.image;

    const sizePrice = (choice: CustomChoice) => getProductById(choice.productId)?.price ?? 0;
    const price = isMouse
        ? config.price + (shell ? config.topShell.price : 0)
        : size ? sizePrice(size) : 0;

    // 선택 요약 (장바구니 옵션 글자)
    const summary = isMouse
        ? [{ label: "색상", value: color?.label ?? "" }, { label: "탑 쉘", value: shell ? shell.label : "추가 안 함" }]
        : [{ label: "사이즈", value: size?.label ?? "" }, { label: "디자인", value: design?.label ?? "" }];

    const reset = () => {
        setColor(initialColor);
        setShell(undefined);
        setSize(initialSize);
        setDesign(!isMouse ? config.designs[0] : undefined);
        setTab(isMouse ? "color" : "size");
        setView(0);
        setPanelOpen(false);
        setToast("");
    };

    const addToCart = () => {
        const keys = isMouse ? [config.key, color?.key ?? "", shell?.key ?? "none"] : [config.key, size?.key ?? "", design?.key ?? ""];
        addCustomItem({
            ...product,
            id: customCartId(keys),
            title: `${config.title} 커스텀`,
            price,
            image: choiceImage(previewChoice ?? { key: "", label: "", productId: product.id }) || product.image,
            size: summary.map((line) => `${line.label} ${line.value}`).join(" · "),
            count: 1,
            link: getCustomPath(product),
        });
        setToast("장바구니에 담았어요.");
    };

    const changeView = (index: number) => setView(index);

    return (
        <section className="keyboard-customize custom-studio">
            {/* 제목 · 상품 상세 링크 (키보드 커스텀 화면과 같은 구성) */}
            <div className="keyboard-customize__heading">
                <div>
                    <Link to={`/products/${product.category}/${product.id}`}>← 상품 상세</Link>
                    <h2>{config.title}</h2>
                </div>
            </div>

            <div className="keyboard-customize__viewer">
                <div className="keyboard-customize__workspace">
                    <div className={`keyboard-customize__stage custom-studio__stage${panelOpen ? " is-panel-open" : ""}`}>
                        <img key={image} className="custom-studio__image" src={image} alt={`${config.title} 미리보기`} />
                    </div>

                    <div className="keyboard-customize__aside">
                        <button type="button" className="keyboard-customize__toggle" aria-expanded={panelOpen}
                            aria-controls="custom-studio-panel" onClick={() => setPanelOpen((open) => !open)}>
                            {panelOpen ? "옵션 닫기" : "커스텀하기"}
                        </button>

                        <aside className="keyboard-customize__panel" id="custom-studio-panel" hidden={!panelOpen}>
                            <h2>제품 필터</h2>
                            <div className="keyboard-customize__tabs custom-studio__tabs" role="group" aria-label="커스텀 항목">
                                {tabs.map((item) => (
                                    <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => setTab(item.id)}>
                                        <span className="custom-studio__icon" style={{ "--icon": `url("/icons/ui/${item.icon}.svg")` } as CSSProperties} aria-hidden="true" />
                                        {item.label}
                                    </button>
                                ))}
                            </div>

                            {/* 마우스 · 색상 */}
                            {isMouse && tab === "color" && (
                                <ul className="custom-studio__rows">
                                    {config.colors.map((choice) => (
                                        <ChoiceRow key={choice.key} choice={choice} image={choiceImage(choice)} selected={color?.key === choice.key}
                                            onSelect={() => { setColor(choice); setView(0); }} />
                                    ))}
                                </ul>
                            )}

                            {/* 마우스 · 탑 쉘 (추가 안 함 + 디자인) */}
                            {isMouse && tab === "shell" && (
                                <>
                                    <p className="custom-studio__note">
                                        {config.topShell.title} · +{won(config.topShell.price)}
                                    </p>
                                    <ul className="custom-studio__tiles">
                                        <li>
                                            <button type="button" className="custom-studio__tile" aria-pressed={!shell} onClick={() => { setShell(undefined); setView(0); }}>
                                                <span className="custom-studio__tile-img custom-studio__tile-img--none">기본</span>
                                                <span>추가 안 함</span>
                                            </button>
                                        </li>
                                        {config.topShell.designs.map((choice) => (
                                            <ChoiceTile key={choice.key} choice={choice} image={choiceImage(choice)} selected={shell?.key === choice.key}
                                                onSelect={() => { setShell(choice); setView(0); }} />
                                        ))}
                                    </ul>
                                </>
                            )}

                            {/* 패드 · 사이즈 */}
                            {!isMouse && tab === "size" && (
                                <ul className="custom-studio__rows">
                                    {config.sizes.map((choice) => (
                                        <ChoiceRow key={choice.key} choice={choice} image={choiceImage(choice)} selected={size?.key === choice.key}
                                            extra={won(sizePrice(choice))} onSelect={() => setSize(choice)} />
                                    ))}
                                </ul>
                            )}

                            {/* 패드 · 디자인 */}
                            {!isMouse && tab === "design" && (
                                <ul className="custom-studio__tiles">
                                    {config.designs.map((choice) => {
                                        const shown = choice.key === "black" && size ? { ...choice, productId: size.productId } : choice;
                                        return <ChoiceTile key={choice.key} choice={choice} image={choiceImage(shown)} selected={design?.key === choice.key}
                                            onSelect={() => { setDesign(choice); setView(0); }} />;
                                    })}
                                </ul>
                            )}

                            {/* 정보 (특징 · 공식 사이트) · 키보드 사양 목록과 같은 칸 */}
                            {tab === "info" && (
                                <div className="custom-studio__info">
                                    <strong>{config.title}{isMouse && ` · ${won(config.price)}`}</strong>
                                    <ul className="keyboard-customize__values">{config.features.map((line) => <li key={line}>{line}</li>)}</ul>
                                    {isMouse && <>
                                        <strong>{config.topShell.title} · {won(config.topShell.price)}</strong>
                                        <ul className="keyboard-customize__values">{config.topShell.features.map((line) => <li key={line}>{line}</li>)}</ul>
                                    </>}
                                    {!isMouse && <>
                                        <strong>패드 크기</strong>
                                        <ul className="keyboard-customize__values">{config.sizes.map((choice) => <li key={choice.key}>{choice.label}: {choice.note}</li>)}</ul>
                                    </>}
                                    <a href={config.link} target="_blank" rel="noreferrer">
                                        자세한 정보 <img src="/icons/ui/external-link.svg" alt="" />
                                    </a>
                                </div>
                            )}

                            {/* 선택한 구성 (키보드의 색상 / 레이아웃 표시와 같은 모양) */}
                            <ul className="keyboard-customize__selected">
                                {summary.map((line) => (
                                    <li key={line.label}>
                                        <span className="keyboard-customize__selected-label">{line.label}</span>
                                        <span className="keyboard-customize__selected-value">{line.value}</span>
                                    </li>
                                ))}
                            </ul>
                        </aside>
                    </div>
                </div>

                {/* 아래 줄: 보기 각도 (왼쪽) · 초기화 · 가격 · 장바구니 담기 (오른쪽) */}
                <div className="keyboard-customize__toolbar">
                    <div className="keyboard-customize__views" role="group" aria-label="보기 각도">
                        {viewList.map((item) => (
                            <button key={item.label} type="button" aria-pressed={view === item.index} onClick={() => changeView(item.index)}>
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <div className="keyboard-customize__actions">
                        <button type="button" onClick={reset}>초기화</button>
                        <strong className="custom-studio__price">{won(price)}</strong>
                        <button type="button" className="custom-studio__cart" onClick={addToCart}>장바구니 담기</button>
                    </div>
                </div>
            </div>

            {toast && (
                <p className="pd-toast" role="status">
                    <img className="pd-toast__icon" src="/icons/check.svg" alt="" />
                    {toast} <Link to="/cart">장바구니 보기</Link>
                </p>
            )}
        </section>
    );
}
