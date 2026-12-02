import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { InlineToast } from "../../components/common/InlineToast";
import { getProductById } from "../../data/productData";
import { choiceImage, customCartId, getCustomArtwork, getCustomPath, type CustomArtwork, type CustomChoice, type CustomConfig } from "../../data/customData";
import { useCartStore } from "../../store/useCartStore";
import { useRequireMember } from "../../types/useRequireMember";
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
const ChoiceTile = memo(function ChoiceTile({ artwork, selected, onSelect }: {
    artwork: CustomArtwork; selected: boolean; onSelect: (artwork: CustomArtwork) => void;
}) {
    return (
        <li>
            <button type="button" className="custom-studio__tile" aria-pressed={selected} onClick={() => onSelect(artwork)}>
                <span className="custom-studio__tile-img"><img src={artwork.thumbnail} alt="" loading="lazy" decoding="async" /></span>
                <span>{artwork.label}</span>
            </button>
        </li>
    );
});

export function CustomStudio({ product, config }: { product: Product; config: CustomConfig }) {
    const requireMember = useRequireMember();
    const addCustomItem = useCartStore((state) => state.addCustomItem);
    const isMouse = config.kind === "mouse";

    // 처음 선택: 들어온 상품의 색상 / 사이즈
    const initialColor = isMouse ? config.colors.find((c) => c.productId === product.id) ?? config.colors[0] : undefined;
    const initialSize = !isMouse ? config.sizes.find((s) => s.productId === product.id) ?? config.sizes[0] : undefined;
    const [color, setColor] = useState(initialColor);
    const [shell, setShell] = useState<CustomChoice | undefined>(undefined); // 탑 쉘은 선택 (추가 안 함 가능)
    const [mousePrint, setMousePrint] = useState<CustomChoice>();
    const [size, setSize] = useState(initialSize);
    const [design, setDesign] = useState(!isMouse ? config.designs[0] : undefined);
    const [tab, setTab] = useState<TabId>(isMouse ? "color" : "size");
    const [panelOpen, setPanelOpen] = useState(false); // 키보드처럼 처음엔 닫힘
    const [view, setView] = useState(0);
    const stage = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof import("./customStudioScene").mountCustomStudio> | null>(null);
    const activeView = useRef(0);
    const [failedPreview, setFailedPreview] = useState("");
    const [shellOnly, setShellOnly] = useState(false);
    const [artworkList, setArtworkList] = useState<{ option: string; designs?: CustomArtwork[] }>();
    const [textureStatus, setTextureStatus] = useState<{ key: string; status: "ready" | "error" }>();
    const [retry, setRetry] = useState(0);
    const updateTexture = useRef<() => void>(() => {});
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
            { id: "design", label: "디자인", icon: "color" },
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
    const previewChoice = isMouse ? shell ?? (shellOnly ? color : mousePrint ?? color) : designChoice;
    const image = (previewChoice && choiceImage(previewChoice)) || product.image;
    const kind = config.kind;
    const colorKey = color?.key ?? "black";
    const sizeKey = size?.key ?? "M";
    const designKey = shell ? "black" : colorKey;
    const texture = previewChoice?.texture;
    const previewKey = [kind, colorKey, sizeKey, shellOnly].join("|");
    const textureKey = [previewKey, designKey, texture, retry].join("|");
    const currentStatus = textureStatus?.key === textureKey ? textureStatus.status : "loading";
    const previewUnavailable = failedPreview === previewKey;
    const officialOption = isMouse
        ? tab === "shell" ? "TOP_SHELL:Top Shell" : colorKey === "quartz" ? "" : `MICE:${colorKey === "white" ? "White" : "Black"}`
        : `MOUSE_MATS:${sizeKey === "M" ? "Medium" : sizeKey === "L" ? "Large" : "XXL"}`;
    const designs = artworkList?.option === officialOption ? artworkList.designs : undefined;
    const showDesigns = tab === "design" || tab === "shell";
    const selectedDesign = isMouse ? (tab === "shell" ? shell : mousePrint) : design;

    useEffect(() => {
        if (!panelOpen || !showDesigns || !officialOption) return;
        let active = true;
        void getCustomArtwork(officialOption).then((designs) => {
            if (active) setArtworkList({ option: officialOption, designs });
        }).catch(() => { if (active) setArtworkList({ option: officialOption }); });
        return () => { active = false; };
    }, [panelOpen, showDesigns, officialOption]);

    useEffect(() => {
        const host = stage.current;
        if (!host) return;
        let active = true;
        void import("./customStudioScene").then(({ mountCustomStudio }) => {
            if (!active) return;
            scene.current = mountCustomStudio(host, { kind, color: colorKey, size: sizeKey, shellOnly });
            scene.current.setView(activeView.current);
            setFailedPreview("");
            updateTexture.current();
        }).catch(() => { if (active) setFailedPreview(previewKey); });
        return () => {
            active = false;
            scene.current?.dispose();
            scene.current = null;
        };
    }, [kind, colorKey, sizeKey, shellOnly, previewKey]);

    useEffect(() => {
        updateTexture.current = () => {
            void scene.current?.setTexture(texture, designKey, (status) => setTextureStatus({ key: textureKey, status }));
        };
        updateTexture.current();
    }, [texture, designKey, textureKey]);

    useEffect(() => {
        activeView.current = view;
        scene.current?.setView(view);
    }, [view]);

    const sizePrice = (choice: CustomChoice) => choice.price ?? getProductById(choice.productId)?.price ?? 0;
    const price = isMouse
        ? config.price + (shell ? config.topShell.price : 0)
        : size ? sizePrice(size) : 0;

    // 선택 요약 (장바구니 옵션 글자)
    const summary = isMouse
        ? [{ label: "색상", value: color?.label ?? "" }, ...(mousePrint ? [{ label: "본체 디자인", value: mousePrint.label }] : []), { label: "탑 쉘", value: shell ? shell.label : "추가 안 함" }]
        : [{ label: "사이즈", value: size?.label ?? "" }, { label: "디자인", value: design?.label ?? "" }];

    const reset = () => {
        setColor(initialColor);
        setShell(undefined);
        setMousePrint(undefined);
        setSize(initialSize);
        setDesign(!isMouse ? config.designs[0] : undefined);
        setTab(isMouse ? "color" : "size");
        setView(0);
        scene.current?.setView(0);
        setShellOnly(false);
        setPanelOpen(false);
        setToast("");
    };

    const addToCart = () => {
        if (!requireMember()) return;
        const keys = isMouse ? [config.key, color?.key ?? "", mousePrint?.key ?? "none", shell?.key ?? "none"] : [config.key, size?.key ?? "", design?.key ?? ""];
        const id = customCartId(keys);
        const cart = useCartStore.getState();
        if (cart.items.some((item) => item.id === id)) {
            cart.removeItem(id);
            setToast("장바구니 담기를 취소했습니다.");
            return;
        }
        addCustomItem({
            ...product,
            id,
            title: `${config.title} 커스텀`,
            price,
            image: choiceImage(previewChoice ?? { key: "", label: "", productId: product.id }) || product.image,
            size: summary.map((line) => `${line.label} ${line.value}`).join(" · "),
            count: 1,
            link: getCustomPath(product),
        });
        setToast("장바구니에 제품을 담았습니다.");
    };

    const changeView = (index: number) => {
        scene.current?.setView(index);
        setView(index);
    };

    const chooseArtwork = useCallback((artwork: CustomArtwork) => {
        const choice = {
            key: `artwork-${artwork.id}`, label: artwork.label,
            image: artwork.thumbnail, texture: artwork.texture, productId: product.id,
        };
        if (!isMouse) setDesign(choice);
        else if (tab === "shell") setShell(choice);
        else {
            setMousePrint(choice);
            setShell(undefined);
            setShellOnly(false);
        }
    }, [isMouse, tab, product.id]);

    return (
        <section className="keyboard-customize custom-studio">
            {/* 제목 (상품 상세로 돌아가기는 위 경로에서) */}
            <div className="keyboard-customize__heading">
                <div>
                    <h2>{config.title}</h2>
                </div>
            </div>

            <div className="keyboard-customize__viewer">
                <div className="keyboard-customize__workspace">
                    <div ref={stage} className="keyboard-customize__stage custom-studio__stage">
                        {texture && !previewUnavailable && currentStatus === "loading" && (
                            <p className="custom-studio__texture-status" role="status">디자인 적용 중…</p>
                        )}
                        {previewUnavailable && <img className="custom-studio__image" src={image} alt={`${config.title} 상품 사진`} />}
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
                                            onSelect={() => { setColor(choice); setMousePrint(undefined); setShellOnly(false); setView(0); }} />
                                    ))}
                                </ul>
                            )}

                            {/* 마우스 · 탑 쉘 (추가 안 함 + 디자인) */}
                            {isMouse && tab === "shell" && (
                                <>
                                    <p className="custom-studio__note">
                                        {config.topShell.title} · +{won(config.topShell.price)}
                                    </p>
                                    <div className="keyboard-customize__views" role="group" aria-label="탑 쉘 미리보기">
                                        <button type="button" aria-pressed={!shellOnly} onClick={() => setShellOnly(false)}>마우스에 적용</button>
                                        <button type="button" aria-pressed={shellOnly} onClick={() => setShellOnly(true)}>탑 쉘만 보기</button>
                                    </div>
                                </>
                            )}

                            {/* 패드 · 사이즈 */}
                            {!isMouse && tab === "size" && (
                                <ul className="custom-studio__rows">
                                    {config.sizes.map((choice) => (
                                        <ChoiceRow key={choice.key} choice={choice} image={choiceImage(choice)} selected={size?.key === choice.key}
                                            extra={won(sizePrice(choice))} onSelect={() => {
                                                if (size?.key === choice.key) return;
                                                setSize(choice);
                                                setDesign(config.designs[0]);
                                            }} />
                                    ))}
                                </ul>
                            )}

                            {showDesigns && (
                                <>
                                    <ul className="custom-studio__tiles" aria-label="개별 디자인">
                                        <li>
                                            <button type="button" className="custom-studio__tile"
                                                aria-pressed={!selectedDesign || selectedDesign.key === "black"}
                                                onClick={() => {
                                                    if (isMouse && tab === "shell") setShell(undefined);
                                                    else if (isMouse) {
                                                        setMousePrint(undefined);
                                                        setShell(undefined);
                                                        setShellOnly(false);
                                                    } else setDesign(config.designs[0]);
                                                }}>
                                                <span className="custom-studio__tile-img">
                                                    {!isMouse && size ? <img src={choiceImage(size)} alt="" /> : "기본"}
                                                </span>
                                                <span>{tab === "shell" ? "추가 안 함" : !isMouse ? "블랙" : "기본 색상"}</span>
                                            </button>
                                        </li>
                                        {designs?.map((artwork) => (
                                            <ChoiceTile key={artwork.id} artwork={artwork}
                                                selected={selectedDesign?.key === `artwork-${artwork.id}`} onSelect={chooseArtwork} />
                                        ))}
                                    </ul>
                                    {!officialOption && <p className="custom-studio__note">이 색상에는 적용할 본체 디자인이 없어요.</p>}
                                    {officialOption && !designs && <p className="custom-studio__note" role="status">
                                        {artworkList?.option === officialOption ? "디자인 목록을 불러오지 못했어요." : "디자인을 불러오는 중이에요."}
                                    </p>}
                                </>
                            )}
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
                                </div>
                            )}

                            {/* 선택한 구성 (키보드의 색상 / 레이아웃 표시와 같은 모양) */}
                            {texture && currentStatus === "error" && (
                                <div className="keyboard-customize__views">
                                    <p className="custom-studio__note" role="status">선택한 디자인 이미지를 불러오지 못했어요.</p>
                                    <button type="button" onClick={() => setRetry((attempt) => attempt + 1)}>다시 시도</button>
                                </div>
                            )}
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
                        {views.map((item) => (
                            <button key={item.label} type="button" aria-pressed={view === item.index} disabled={previewUnavailable} onClick={() => changeView(item.index)}>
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

            <InlineToast floating text={toast} onClose={() => setToast("")}
                action={toast === "장바구니에 제품을 담았습니다." && <Link to="/cart">장바구니 보기</Link>} />
        </section>
    );
}
