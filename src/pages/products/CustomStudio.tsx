import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { InlineToast } from "../../components/common/InlineToast";
import { getProductById } from "../../data/productData";
import { choiceImage, customCartId, customCollections, getCustomArtwork, mouseFinishes, type CustomArtwork, type CustomChoice, type CustomConfig, type MouseSticker } from "../../data/customData";
import { useCartStore } from "../../store/useCartStore";
import { useMediaQuery } from "../../types/useMediaQuery";
import { useFitEditorHeight } from "../../types/useFitEditorHeight";
import { useRequireMember } from "../../types/useRequireMember";
import type { Product } from "../../types/product";
import { MouseFinishOptions, MouseStickerOptions, MouseTextOptions, type MouseLettering } from "./MouseEditorOptions";

// =========================================================
// 마우스 · 마우스 패드 커스터마이징 (Razer Customs)
// 키보드 커스텀 화면(.keyboard-customize)과 같은 틀: 상품 상세 링크 · 제목 → 미리보기 (오른쪽 위 커스텀하기 → 제품 필터 창)
// → 아래 줄 보기 각도 · 초기화 · 가격 · 장바구니 담기
// 마우스 전용 부분만 .custom-studio__* (style/ProductCustomize.scss) · 태블릿 · 모바일은 style/mobile.scss product-customize
// =========================================================

type TabId = "color" | "size" | "design" | "sticker" | "info" | "text";

const mouseSteps: TabId[] = ["color", "sticker", "text"];
// 패드: 마우스와 같은 옵션 창 (왼쪽 단계 목록 · 아래 초기화 · 장바구니)
const padSteps: TabId[] = ["size", "design", "info"];
const stepLabels: Record<TabId, string> = {
    color: "색상 선택", design: "디자인 선택", sticker: "스티커 선택", text: "문구", size: "사이즈 선택", info: "선택한 구성",
};

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const views = [
    { index: 0, label: "기본 각도" },
    { index: 1, label: "상단" },
    { index: 2, label: "측면" },
];

const pochaccoDesigns: CustomArtwork[] = Array.from({ length: 8 }, (_, index) => {
    const src = "/images/customs/editor-tools/pochacco-" + (index + 1) + ".png";
    return { id: "pochacco-editor-" + (index + 1), label: "포차코 디자인 " + (index + 1), thumbnail: src, texture: src };
});

const initialLettering: MouseLettering = {
    text: "", color: "#f0f0f0", x: 0.5, y: 0.42, scale: 0.24, rotation: 0,
};

const mouseInputs = [
    ["left-click", "왼쪽 클릭"], ["wheel", "휠 클릭"], ["right-click", "오른쪽 클릭"],
    ["back", "뒤로 버튼"], ["forward", "앞으로 버튼"],
] as const;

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

// 디자인 칸 (사진만 · 이름은 화면에 쓰지 않고 읽기용으로만)
function ChoiceTile({ artwork, selected, onSelect }: {
    artwork: CustomArtwork; selected: boolean; onSelect: (artwork: CustomArtwork) => void;
}) {
    return (
        <li>
            <button type="button" className="custom-studio__tile" aria-pressed={selected} aria-label={artwork.label} title={artwork.label}
                onClick={() => onSelect(artwork)}>
                <span className="custom-studio__tile-img"><img src={artwork.thumbnail} alt="" loading="lazy" decoding="async" /></span>
            </button>
        </li>
    );
}

export function CustomStudio({ product, config }: { product: Product; config: CustomConfig }) {
    const addCustomItem = useCartStore((state) => state.addCustomItem);
    const requireMember = useRequireMember();
    const isMouse = config.kind === "mouse";
    const { pathname, search } = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const collection = customCollections.find(({ name }) => name === searchParams.get("collection"));
    const startsWithShell = isMouse && searchParams.get("mode") === "shell";
    const initialTab = isMouse ? "color" : collection ? "design" : "size";
    // 마우스 · 패드 모두 같은 편집 화면 (제목 · 커스텀하기 · 옵션 창 · 아래 버튼 줄)
    const integrated = true;
    const steps = isMouse ? mouseSteps : padSteps;
    const labelFor = (item: TabId) => integrated && item === "color" ? "색상·디자인"
        : integrated && item === "sticker" ? "스티커·패턴" : stepLabels[item];

    // 처음 선택: 들어온 상품의 색상 / 사이즈
    const initialColor = isMouse ? config.colors.find((c) => c.productId === product.id) ?? config.colors[0] : undefined;
    const initialSize = !isMouse ? config.sizes.find((s) => s.productId === product.id) ?? config.sizes[0] : undefined;
    const color = initialColor;
    const [shell, setShell] = useState<CustomChoice | undefined>(undefined); // 탑 쉘은 선택 (추가 안 함 가능)
    const [mousePrint, setMousePrint] = useState<CustomChoice>();
    const [presetEnabled, setPresetEnabled] = useState(true);
    const [preset, setPreset] = useState<{ collection: string; choice: CustomChoice }>();
    const [finishIndex, setFinishIndex] = useState<number>();
    const [lettering, setLettering] = useState(initialLettering);
    const [sticker, setSticker] = useState<MouseSticker>();
    const [testingInput, setTestingInput] = useState(false);
    const [lastInput, setLastInput] = useState("");
    const mousePress = useRef<{ id: number; button: number; x: number; y: number } | undefined>(undefined);
    const [size, setSize] = useState(initialSize);
    const [design, setDesign] = useState(!isMouse ? config.designs[0] : undefined);
    const [tab, setTab] = useState<TabId>(initialTab);
    // 옵션 창: PC 는 처음에 닫힘 (커스텀하기로 열기 · 옵션 닫기로 닫기) · 태블릿은 항상 아래에 보임
    const [panelOpen, setPanelOpen] = useState(false);
    const panelAlwaysShown = useMediaQuery("(max-width: 1399px)");
    const [view, setView] = useState(0);
    const stage = useRef<HTMLDivElement>(null);
    // PC: 미리보기 ~ 아래 버튼 줄까지 화면 한눈에
    const workspaceRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    useFitEditorHeight(workspaceRef, toolbarRef, integrated);
    const scene = useRef<ReturnType<typeof import("./customStudioScene").mountCustomStudio> | null>(null);
    const activeView = useRef(0);
    const [failedPreview, setFailedPreview] = useState("");
    const [shellOnly, setShellOnly] = useState(startsWithShell);
    const [artworkList, setArtworkList] = useState<{ key: string; designs?: CustomArtwork[] }>();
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

    const tabs: { id: TabId; label: string; icon: string }[] = [
            { id: "size", label: "사이즈", icon: "fullscreen" },
            { id: "design", label: "디자인", icon: "color" },
            { id: "info", label: "정보", icon: "info" },
    ];
    const theme = collection?.name === "Pochacco" ? "pochacco" : !collection || collection.name === "Razer" || collection.name === "Create your own" ? "razer" : undefined;
    // 콜라보 배경 (제품을 뺀 편집용 이미지 · images/customs/collections/editor) · 마우스 · 패드 모두
    const editorBackground = collection
        ? collection.background.replace("/collections/", "/collections/editor/")
        : undefined;

    // 블랙(기본) 디자인은 고른 사이즈의 상품 사진
    const designChoice = design && size && design.key === "black" ? { ...design, productId: size.productId } : design;
    // 미리보기 사진: 마우스는 탑 쉘을 고르면 탑 쉘 디자인 · 아니면 본체 색상 / 패드는 디자인
    const presetChoice = presetEnabled && preset?.collection === collection?.name ? preset?.choice : undefined;
    const bodyPrint = mousePrint ?? presetChoice;
    const previewChoice = isMouse ? shell ?? (shellOnly ? color : bodyPrint ?? color) : designChoice;
    const image = (previewChoice && choiceImage(previewChoice)) || product.image;
    const kind = config.kind;
    const colorKey = color?.key ?? "black";
    const sizeKey = size?.key ?? "M";
    const designKey = shell ? "black" : colorKey;
    const texture = previewChoice?.texture;
    const previewKey = [kind, colorKey, sizeKey, shellOnly].join("|");
    const finish = finishIndex === undefined ? undefined : mouseFinishes[finishIndex];
    const hasDecoration = Boolean(texture || sticker || finish || lettering.text.trim());
    const textureKey = [previewKey, designKey, texture, finishIndex, JSON.stringify(sticker), JSON.stringify(lettering), retry].join("|");
    const currentStatus = textureStatus?.key === textureKey ? textureStatus.status : "loading";
    const previewUnavailable = failedPreview === previewKey;
    const officialOption = isMouse
        ? startsWithShell ? "TOP_SHELL:Top Shell" : colorKey === "quartz" ? "" : `MICE:${colorKey === "white" ? "White" : "Black"}`
        : `MOUSE_MATS:${sizeKey === "M" ? "Medium" : sizeKey === "L" ? "Large" : "XXL"}`;
    const collectionName = tab === "design" || (isMouse && tab === "color") ? collection?.name : undefined;
    const localDesigns = isMouse && !startsWithShell && collectionName === "Pochacco";
    const artworkKey = `${officialOption}|${collectionName ?? ""}`;
    const designs = localDesigns ? pochaccoDesigns : artworkList?.key === artworkKey ? artworkList.designs : undefined;
    const showDesigns = tab === "design" || (isMouse && tab === "color");
    const selectedDesign = isMouse ? (startsWithShell ? shell : bodyPrint) : design;

    const presetCollection = isMouse && !startsWithShell ? collection?.name : undefined;
    const presetColor = initialColor?.key;
    useEffect(() => {
        if (!presetCollection || presetColor === "quartz") return;
        let active = true;
        const request = presetCollection === "Pochacco" ? Promise.resolve(pochaccoDesigns)
            : getCustomArtwork(presetColor === "white" ? "MICE:White" : "MICE:Black", presetCollection);
        void request.then(([artwork]) => {
            if (active && artwork) setPreset({ collection: presetCollection, choice: {
                key: `artwork-${artwork.id}`, label: artwork.label, image: artwork.thumbnail, texture: artwork.texture, productId: product.id,
            } });
        }).catch(() => {});
        return () => { active = false; };
    }, [presetCollection, presetColor, product.id]);

    useEffect(() => {
        if (!(panelOpen || panelAlwaysShown) || !showDesigns || !officialOption || localDesigns) return;
        let active = true;
        void getCustomArtwork(officialOption, collectionName).then((designs) => {
            if (active) setArtworkList({ key: artworkKey, designs });
        }).catch(() => { if (active) setArtworkList({ key: artworkKey }); });
        return () => { active = false; };
    }, [panelOpen, panelAlwaysShown, showDesigns, officialOption, collectionName, artworkKey, localDesigns]);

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
            void scene.current?.setTexture(texture, designKey, (status) => setTextureStatus({ key: textureKey, status }), finish?.slice(1), sticker, lettering);
        };
        updateTexture.current();
    }, [texture, designKey, textureKey, finish, sticker, lettering]);

    useEffect(() => {
        activeView.current = view;
        scene.current?.setView(view);
    }, [view]);

    useEffect(() => {
        const preview = stage.current;
        if (!testingInput || !preview) return;
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            event.stopPropagation();
            if (!event.deltaY) return;
            setLastInput(event.deltaY < 0 ? "휠 위로" : "휠 아래로");
            scene.current?.testMouseInput("wheel", Math.sign(event.deltaY));
        };
        preview.addEventListener("wheel", onWheel, { capture: true, passive: false });
        return () => preview.removeEventListener("wheel", onWheel, true);
    }, [testingInput]);

    const sizePrice = (choice: CustomChoice) => choice.price ?? getProductById(choice.productId)?.price ?? 0;
    const price = isMouse
        ? config.price + (shell ? config.topShell.price : 0)
        : size ? sizePrice(size) : 0;

    // 선택 요약 (장바구니 옵션 글자)
    const summary = isMouse
        ? [
            { label: "색상", value: finish?.[0] ?? color?.label ?? "" },
            ...(bodyPrint ? [{ label: "본체 디자인", value: bodyPrint.label }] : []),
            { label: "탑 쉘", value: shell?.label ?? "추가 안 함" },
            ...(lettering.text.trim() ? [{ label: "문구", value: lettering.text.trim() }] : []),
            ...(sticker ? [{ label: "스티커", value: String(sticker.id) }] : []),
        ]
        : [{ label: "사이즈", value: size?.label ?? "" }, { label: "디자인", value: design?.label ?? "" }];

    const reset = () => {
        setShell(undefined);
        setMousePrint(undefined);
        setPresetEnabled(true);
        setFinishIndex(undefined);
        setSticker(undefined);
        setLettering(initialLettering);
        setTestingInput(false);
        setLastInput("");
        setSize(initialSize);
        setDesign(!isMouse ? config.designs[0] : undefined);
        setTab(initialTab);
        setView(0);
        scene.current?.setView(0);
        setShellOnly(startsWithShell);
        setPanelOpen(false);
        setToast("");
    };

    const addToCart = () => {
        if (!requireMember("장바구니는 로그인 후 이용할 수 있어요.")) return;
        const keys = isMouse ? [config.key, color?.key ?? "", bodyPrint?.key ?? "none", shell?.key ?? "none"] : [config.key, size?.key ?? "", design?.key ?? ""];
        if (finishIndex !== undefined) keys.push(`finish-${finishIndex}`);
        if (lettering.text.trim()) keys.push(JSON.stringify(lettering));
        if (sticker) keys.push([sticker.id, sticker.x, sticker.y, sticker.scale, sticker.rotation].join(":"));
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
            link: pathname + search,
            inventoryProductId: isMouse ? (color?.productId ?? product.id) : (size?.productId ?? product.id),
            customShell: isMouse && Boolean(shell),
        });
        setToast("장바구니에 제품을 담았습니다.");
    };

    const changeView = (index: number) => {
        scene.current?.setView(index);
        setView(index);
    };

    const chooseArtwork = (artwork: CustomArtwork) => {
        const choice = {
            key: `artwork-${artwork.id}`, label: artwork.label,
            image: artwork.thumbnail, texture: artwork.texture, productId: product.id,
        };
        if (!isMouse) setDesign(choice);
        else if (startsWithShell) setShell(choice);
        else {
            setMousePrint(choice);
            setPresetEnabled(false);
            setShell(undefined);
            setShellOnly(false);
        }
    };

    return (
        <section className={`keyboard-customize custom-studio${collection ? " custom-studio--collection" : ""}${integrated ? " custom-studio--mouse-editor custom-studio--integrated" : ""}${!isMouse ? " custom-studio--pad" : ""}`}>
            <div className="keyboard-customize__heading">
                <div>
                    {integrated || collection ? <h1>커스터마이징</h1> : <h2>{config.title}</h2>}
                </div>
                {(integrated || collection) && <button type="button" onClick={reset}>초기화</button>}
            </div>

            <div className="keyboard-customize__viewer"
                style={editorBackground ? { "--editor-background": `url("${editorBackground}")` } as CSSProperties : undefined}>
                {editorBackground && collection ? (
                    <div className="custom-studio__collection-strip">
                        <img className="custom-studio__collection-banner" src={collection.logo} alt={collection.label} />
                    </div>
                ) : (collection || theme) && (
                    <img className={`custom-studio__collection-banner${theme ? " is-full" : ""}`}
                        src={theme ? `/images/customs/editor-${theme}-banner.webp` : collection?.logo}
                        alt={collection?.label ?? "Razer"} />
                )}
                <div ref={workspaceRef} className="keyboard-customize__workspace" data-theme={theme} data-collection-background={editorBackground ? "" : undefined}>
                    <div ref={stage} className="keyboard-customize__stage custom-studio__stage" tabIndex={testingInput ? 0 : undefined}
                        data-no-drag={testingInput ? "" : undefined}
                        onContextMenu={testingInput ? (event) => event.preventDefault() : undefined}
                        onAuxClick={testingInput ? (event) => event.preventDefault() : undefined}
                        onPointerDownCapture={testingInput ? (event) => {
                            const input = mouseInputs[event.button];
                            if (!input || event.pointerType !== "mouse") return;
                            if (event.button === 0) {
                                mousePress.current = { id: event.pointerId, button: event.button, x: event.clientX, y: event.clientY };
                                return;
                            }
                            event.preventDefault();
                            event.stopPropagation();
                            setLastInput(input[1]);
                            scene.current?.testMouseInput(input[0]);
                        } : undefined}
                        onPointerCancel={testingInput ? () => { mousePress.current = undefined; } : undefined}
                        onPointerUpCapture={testingInput ? (event) => {
                            const press = mousePress.current;
                            mousePress.current = undefined;
                            if (!press || press.id !== event.pointerId || event.button !== 0) return;
                            if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) return;
                            const [part, label] = mouseInputs[press.button];
                            setLastInput(label);
                            scene.current?.testMouseInput(part);
                        } : undefined}>
                        {hasDecoration && !previewUnavailable && currentStatus === "loading" && (
                            <p className="custom-studio__texture-status" role="status">디자인 적용 중…</p>
                        )}
                        {previewUnavailable && <img className="custom-studio__image" src={image} alt={`${config.title} 상품 사진`} />}
                    </div>

                    <div className="keyboard-customize__aside">
                        {/* 커스텀하기 / 옵션 닫기 (PC · 키보드 커스텀과 같은 버튼 · 태블릿은 옵션 창이 항상 아래에 보임) */}
                        <button type="button" className="keyboard-customize__toggle" aria-expanded={panelOpen}
                            aria-controls="custom-studio-panel" onClick={() => setPanelOpen((open) => !open)}>
                            {panelOpen ? "옵션 닫기" : "커스텀하기"}
                        </button>

                        <aside className="keyboard-customize__panel" id="custom-studio-panel" hidden={!panelOpen}>
                            {/* 태블릿: 왼쪽 단계 목록 (PC 에서는 숨김 · 이전 / 다음으로 이동) */}
                            {integrated && <div className="custom-studio__step-nav" role="group" aria-label="커스텀 단계">
                                <span className="studio-device-label">{isMouse ? "마우스" : "마우스 패드"}</span>
                                {steps.map((item) => (
                                    <button key={item} type="button" aria-pressed={tab === item} onClick={() => setTab(item)}>{labelFor(item)}</button>
                                ))}
                            </div>}
                            <h2>{integrated ? labelFor(tab) : "제품 필터"}</h2>
                            {!integrated && (
                            <div className="keyboard-customize__tabs custom-studio__tabs" role="group" aria-label="커스텀 항목">
                                {tabs.map((item) => (
                                    <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => setTab(item.id)}>
                                        <span className="custom-studio__icon" style={{ "--icon": `url("/icons/ui/${item.icon}.svg")` } as CSSProperties} aria-hidden="true" />
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                            )}

                            {isMouse && tab === "color" && (
                                <div className="studio-option-block">
                                    {integrated && <p>본체 색상</p>}
                                    <MouseFinishOptions finish={finishIndex} onChange={(index) => setFinishIndex(finishIndex === index ? undefined : index)} />
                                </div>
                            )}
                            {isMouse && tab === "text" && <MouseTextOptions lettering={lettering} onChange={setLettering} />}
                            {isMouse && tab === "sticker" && <MouseStickerOptions integrated={integrated} sticker={sticker} onChange={setSticker} />}

                            {/* 마우스 · 탑 쉘 (추가 안 함 + 디자인) */}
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
                                    {integrated && tab === "color" && <p className="studio-option-title">디자인 선택</p>}
                                    <ul className="custom-studio__tiles" aria-label="개별 디자인">
                                        {!localDesigns && <li>
                                            <button type="button" className="custom-studio__tile"
                                                aria-label={startsWithShell ? "추가 안 함" : !isMouse ? "블랙" : "기본 색상"}
                                                aria-pressed={!selectedDesign || selectedDesign.key === "black"}
                                                onClick={() => {
                                                    if (isMouse && startsWithShell) setShell(undefined);
                                                    else if (isMouse) {
                                                        setMousePrint(undefined);
                                                        setPresetEnabled(false);
                                                        setShell(undefined);
                                                        setShellOnly(false);
                                                    } else setDesign(config.designs[0]);
                                                }}>
                                                <span className="custom-studio__tile-img">
                                                    {!isMouse && size ? <img src={choiceImage(size)} alt="" /> : "기본"}
                                                </span>
                                            </button>
                                        </li>}
                                        {designs?.map((artwork) => (
                                            <ChoiceTile key={artwork.id} artwork={artwork}
                                                selected={selectedDesign?.key === `artwork-${artwork.id}`} onSelect={chooseArtwork} />
                                        ))}
                                    </ul>
                                    {!officialOption && <p className="custom-studio__note">이 색상에는 적용할 본체 디자인이 없어요.</p>}
                                    {officialOption && !designs && <p className="custom-studio__note" role="status">
                                        {artworkList?.key === artworkKey ? "디자인 목록을 불러오지 못했어요." : "디자인을 불러오는 중이에요."}
                                    </p>}
                                </>
                            )}
                            {tab === "info" && (
                                <div className="custom-studio__info">
                                    <strong>{config.title}{isMouse && ` · ${won(config.price)}`}</strong>
                                    <ul className="keyboard-customize__values">{config.features.map((line) => <li key={line}>{line}</li>)}</ul>
                                    {!isMouse && <>
                                        <strong>패드 크기</strong>
                                        <ul className="keyboard-customize__values">{config.sizes.map((choice) => <li key={choice.key}>{choice.label}: {choice.note}</li>)}</ul>
                                    </>}
                                </div>
                            )}

                            {/* 선택한 구성 (키보드의 색상 / 레이아웃 표시와 같은 모양) */}
                            {hasDecoration && currentStatus === "error" && (
                                <div className="keyboard-customize__views">
                                    <p className="custom-studio__note" role="status">선택한 디자인 이미지를 불러오지 못했어요.</p>
                                    <button type="button" onClick={() => setRetry((attempt) => attempt + 1)}>다시 시도</button>
                                </div>
                            )}
                            {tab === "info" && <ul className="keyboard-customize__selected">
                                {summary.map((line) => (
                                    <li key={line.label}>
                                        <span className="keyboard-customize__selected-label">{line.label}</span>
                                        <span className="keyboard-customize__selected-value">{line.value}</span>
                                    </li>
                                ))}
                            </ul>}
                            {integrated && (
                                <div className="custom-studio__step-actions">
                                    {/* 태블릿: 아래 줄 왼쪽 현재 단계 · 초기화 (PC 에서는 숨김) */}
                                    <span className="custom-studio__step-current">{tab === "text" && lettering.text.trim() ? lettering.text.trim() : labelFor(tab)}</span>
                                    <button type="button" className="custom-studio__step-reset" onClick={reset}>초기화</button>
                                    <button type="button" onClick={addToCart}>장바구니 담기</button>
                                </div>
                            )}
                        </aside>
                    </div>
                </div>

                {/* 아래 줄: 보기 각도 (왼쪽) · 초기화 · 가격 · 장바구니 담기 (오른쪽) */}
                <div className="keyboard-customize__toolbar" ref={toolbarRef}>
                    <div className="keyboard-customize__views" role="group" aria-label="보기 각도">
                        {views.map((item) => (
                            <button key={item.label} type="button" aria-pressed={view === item.index} disabled={previewUnavailable} onClick={() => changeView(item.index)}>
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <div className="keyboard-customize__actions">
                        {isMouse ? (
                            <>
                                {testingInput && <span role="status">{lastInput || "미리보기에서 마우스 버튼을 누르거나 휠을 굴려보세요."}</span>}
                                <button type="button" aria-pressed={testingInput} onClick={() => {
                                    setLastInput("");
                                    setTestingInput(!testingInput);
                                    if (!testingInput) window.requestAnimationFrame(() => stage.current?.focus());
                                }}>마우스 체험</button>
                            </>
                        ) : <>
                        {collection ? (
                            <button type="button" onClick={() => setSearchParams((params) => {
                                const next = new URLSearchParams(params);
                                next.delete("collection");
                                return next;
                            })}>전체 디자인</button>
                        ) : !integrated && <button type="button" onClick={reset}>초기화</button>}
                        {/* 패드도 마우스처럼 초기화 · 장바구니는 옵션 창 아래 · 가격만 아래 줄에 */}
                        <strong className="custom-studio__price">{won(price)}</strong>
                        {!integrated && <button type="button" className="custom-studio__cart" onClick={addToCart}>장바구니 담기</button>}
                        </>}
                    </div>
                </div>
            </div>

            <InlineToast floating text={toast} onClose={() => setToast("")}
                action={toast === "장바구니에 제품을 담았습니다." && <Link to="/cart">장바구니 보기</Link>} />
        </section>
    );
}
