import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useMatch, useNavigate, useParams } from "react-router-dom";
import { getProductById } from "../../data/productData";
import { getKeyboardSoundSrc } from "../../data/keyboardSound";
import { getKeyboardBuilderPath, getProductPreview, isKeyboardProduct, keyboardBuilderPath, keyboardBuilderProductIds } from "../../data/keyboardPreview";
import { getCustomConfig } from "../../data/customData";
import { CustomStudio } from "./CustomStudio";
import { customizeImages } from "../../data/pageImages";
import { useFitEditorHeight } from "../../types/useFitEditorHeight";
import { useMediaQuery } from "../../types/useMediaQuery";
import type { Product } from "../../types/product";
import { KeyboardEditorOptions } from "./KeyboardEditorOptions";
import { useRequireMember } from "../../types/useRequireMember";
import { useCartStore } from "../../store/useCartStore";
import { InlineToast } from "../../components/common/InlineToast";
import type { KeyboardAppearance, KeyboardLighting, mountKeyboardScene, SwitchFeel, ViewAngle } from "./keyboardScene";
import "../../style/ProductCustomize.scss";

const views: { id: ViewAngle; label: string }[] = [
    { id: "hero", label: "기본 각도" },
    { id: "top", label: "상단" },
    { id: "left", label: "왼쪽" },
    { id: "right", label: "오른쪽" },
];
function getSpecs(product: Product) {
    const read = (code: string) => (product.technicalSpecifications ?? [])
        .flatMap(group => group.features).find(feature => feature.code === code)?.values ?? [];
    const readFilter = (code: string) => (product.filters ?? [])
        .flatMap(group => group.features).find(feature => feature.code === code)?.values ?? [];
    const prefer = (primary: string[], secondary: string[]) => primary.length ? primary : secondary;
    const switches = prefer(read("switch-type"), product.specs?.switches ?? []);
    const lighting = product.specs?.chroma;
    const text = [...switches, ...(product.specs?.switches ?? []), product.title].join(" ");
    // 상품명은 실제 장착 스위치를 우선 판별하는 데 사용합니다.
    const skuSwitch = /오렌지|orange/i.test(product.title) ? "tactile"
        : /그린 스위치|green switch/i.test(product.title) ? "clicky"
            : /옐로우|yellow/i.test(product.title) ? "linear" : undefined;
    const feel: SwitchFeel | undefined = skuSwitch ?? (/택타일|tactile/i.test(text) ? "tactile"
        : /클릭키|clicky/i.test(text) ? "clicky" : /리니어|linear/i.test(text) ? "linear" : undefined);
    return {
        feel,
        values: {
            size: prefer(read("size"), readFilter("keyboard-size")),
            switch: switches,
            connection: prefer(read("connectivity"), product.specs?.connectionDetails ?? product.specs?.connection
                ?.map(mode => mode === "wired" ? "유선" : "무선") ?? []),
            rgb: prefer(read("lighting"), lighting == null ? [] : [lighting ? "Chroma RGB 지원" : "Chroma RGB 미지원"]),
            media: prefer(read("media-keys"), readFilter("media-keys")),
        },
    };
}

type SceneControls = Parameters<Parameters<typeof mountKeyboardScene>[2]["onReady"]>[0];

const builderViews: typeof views = [views[0], views[1], { id: "left", label: "측면" }];
const builderLayoutModels = [1025, 1027, 1006];
const switchSample: Record<SwitchFeel, string> = {
    clicky: "/sounds/keyboards/mechanical-gen3-green.wav",
    linear: "/sounds/keyboards/mechanical-gen3-yellow.wav",
    tactile: "/sounds/keyboards/mechanical-gen3-orange.wav",
};

function ProductViewer({ product, builder }: { product: Product; builder: boolean }) {
    const navigate = useNavigate();
    const isKeyboard = product.category === "keyboards";
    const preview = getProductPreview(product);
    const modelUrl = preview?.src;
    const soundSrc = builder ? getKeyboardSoundSrc(product) : undefined;
    const specs = getSpecs(product);
    const feel = specs.feel ?? (builder ? "linear" : undefined);
    const requireMember = useRequireMember();
    const previewFeel = useRef<SwitchFeel | undefined>(undefined);
    const appearanceRef = useRef<KeyboardAppearance | null>(null);
    const lightingRef = useRef<KeyboardLighting | null>(null);
    const [editorToast, setEditorToast] = useState("");
    const [editorReset, setEditorReset] = useState(0);
    useEffect(() => {
        if (!editorToast) return;
        const timeout = window.setTimeout(() => setEditorToast(""), 2500);
        return () => window.clearTimeout(timeout);
    }, [editorToast]);
    const layoutName = [product.title, ...specs.values.size].join(" ");
    const layout = product.id === 1021 || /tenkeyless|\bTKL\b|텐키리스/i.test(layoutName) ? 1
        : product.series === "joro" || /compact|mini|\b[67]5%/i.test(layoutName) ? 2 : 0;
    const compactLayout = builder && layout === 2 ? (/65%/.test(layoutName) ? "65% Compact" : "60% Compact") : undefined;
    const supportsLighting = product.specs?.chroma ?? specs.values.rgb.some(value => /chroma/i.test(value));
    const lightingFallback = product.id === 1091 ? "lavender" : (isKeyboard && supportsLighting) || product.id === 1090 ? "rainbow" : undefined;
    const edgeLighting = product.series === "blackwidow-v4-pro";
    const lightColor = product.series === "joro" ? "#44d62c" : undefined;
    const stage = useRef<HTMLDivElement>(null);
    const toolbar = useRef<HTMLDivElement>(null);
    const captureButton = useRef<HTMLButtonElement>(null);
    const scene = useRef<SceneControls | null>(null);
    const [view, setView] = useState<ViewAngle>("hero");
    // PC 직접 만들기: 마우스 커스터마이징과 같은 화면 (옵션 창 처음엔 닫힘) · 태블릿은 옵션 창이 항상 아래에 보임
    const isPc = useMediaQuery("(min-width: 1400px)");
    const studioLayout = builder && isPc;
    // PC 직접 만들기: 미리보기 ~ 아래 버튼 줄까지 화면 한눈에
    const builderWorkspace = useRef<HTMLDivElement>(null);
    useFitEditorHeight(builderWorkspace, toolbar, studioLayout);
    const [panelOpen, setPanelOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const [canType, setCanType] = useState(false);
    const [canLight, setCanLight] = useState(false);
    const [capture, setCapture] = useState(false);
    const [lastKey, setLastKey] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!stage.current || !modelUrl) return;
        const controller = new AbortController();
        const container = stage.current;
        const failed = (message: string) => {
            scene.current = null;
            setReady(false);
            setCanType(false);
            setCanLight(false);
            setCapture(false);
            setError(message);
        };
        void import("./keyboardScene").then(({ mountKeyboardScene }) => mountKeyboardScene(container, modelUrl, {
            signal: controller.signal,
            getFeel: () => previewFeel.current ?? feel,
            lightingFallback,
            edgeLighting,
            lightColor,
            builder,
            modelId: builder ? product.id : undefined,
            getSoundSrc: builder ? () => previewFeel.current ? switchSample[previewFeel.current] : soundSrc : undefined,
            onReady: controls => {
                scene.current = controls;
                if (appearanceRef.current) controls.setAppearance(appearanceRef.current);
                if (lightingRef.current) controls.setLightingOptions(lightingRef.current);
                setCanType(controls.canType);
                setCanLight(controls.canLight);
                setReady(true);
            },
            onCapture: enabled => {
                setCapture(enabled);
                setLastKey("");
            },
            onKey: setLastKey,
            onError: failed,
        })).catch(() => {
            if (!controller.signal.aborted) failed("3D 뷰어를 불러오지 못했어요. 새로고침해서 다시 시도해 주세요.");
        });
        return () => {
            controller.abort();
            scene.current = null;
        };
    }, [modelUrl, feel, lightingFallback, edgeLighting, lightColor, builder, soundSrc, product.id]);

    const applyAppearance = useCallback((value: KeyboardAppearance) => {
        appearanceRef.current = value;
        scene.current?.setAppearance(value);
    }, []);
    const applyLighting = (value: KeyboardLighting | null) => {
        lightingRef.current = value;
        scene.current?.setLightingOptions(value);
    };
    const addKeyboard = () => {
        if (!requireMember("장바구니는 로그인 후 이용할 수 있어요.")) return;
        const cart = useCartStore.getState();
        if (cart.items.some(item => item.id === product.id)) {
            cart.removeItem(product.id);
            setEditorToast("장바구니 담기를 취소했습니다.");
            return;
        }
        cart.addItem(product);
        setEditorToast("장바구니에 제품을 담았습니다.");
    };

    function changeView(next: ViewAngle) {
        scene.current?.setView(next);
        setView(next);
    }
    function reset() {
        scene.current?.setCapture(false);
        previewFeel.current = undefined;
        applyLighting(null);
        setEditorReset(version => version + 1);
        changeView("hero");
        setPanelOpen(false);
        setLastKey("");
    }
    useLayoutEffect(() => {
        if (builder) return;
        const workspace = stage.current?.parentElement;
        const controls = toolbar.current;
        if (!workspace || !controls) return;

        const fitWorkspace = () => {
            const top = (stage.current ?? workspace).getBoundingClientRect().top + window.scrollY;
            const available = window.innerHeight - top - controls.offsetHeight;
            workspace.style.setProperty("--keyboard-workspace-height", `${available}px`);
        };

        const observer = new ResizeObserver(fitWorkspace);
        observer.observe(controls);
        if (workspace.parentElement?.previousElementSibling) {
            observer.observe(workspace.parentElement.previousElementSibling);
        }
        const header = document.querySelector(".header");
        if (header) observer.observe(header);
        window.addEventListener("resize", fitWorkspace);
        fitWorkspace();
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", fitWorkspace);
            workspace.style.removeProperty("--keyboard-workspace-height");
        };
    }, [builder]);

    const status = error || (!preview ? "이 상품의 3D 모델을 준비 중이에요." : !ready ? "3D 모델을 불러오는 중이에요." : "");
    const canChangeLighting = ready && canLight;

    return (
        <section className={`keyboard-customize keyboard-customize--product keyboard-customize--integrated${builder ? " keyboard-customize--builder" : ""}`}>
            <div className="keyboard-customize__heading">
                <div>
                    {studioLayout ? <h1>커스터마이징</h1> : builder ? <h1>키보드 직접 만들기</h1> : <h2>{product.title}</h2>}
                </div>
                {builder && <div className="keyboard-customize__heading-tools">
                <div className="keyboard-customize__model">
                    <span id="keyboard-builder-model-label">모델 선택</span>
                    <details onBlur={event => {
                        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                    }} onKeyDown={event => {
                        if (event.key !== "Escape" || !event.currentTarget.open) return;
                        event.currentTarget.open = false;
                        event.currentTarget.querySelector("summary")?.focus();
                    }}>
                        <summary aria-labelledby="keyboard-builder-model-label keyboard-builder-model-value">
                            <span id="keyboard-builder-model-value">{product.title}</span>
                        </summary>
                        <ul aria-labelledby="keyboard-builder-model-label">
                            {keyboardBuilderProductIds.map(id => <li key={id}>
                                <button type="button" aria-pressed={id === product.id} onClick={event => {
                                    const dropdown = event.currentTarget.closest("details");
                                    if (dropdown) dropdown.open = false;
                                    dropdown?.querySelector("summary")?.focus({ preventScroll: true });
                                    if (id !== product.id) void navigate(getKeyboardBuilderPath(id), { state: { keepScroll: true } });
                                }}>{getProductById(id)?.title}</button>
                            </li>)}
                        </ul>
                    </details>
                </div>
                {studioLayout && <button type="button" className="keyboard-customize__reset" onClick={reset}>초기화</button>}
                </div>}
            </div>
            <div className="keyboard-customize__viewer">
                {builder && <div className="keyboard-customize__banner" aria-hidden="true" />}
                <div className="keyboard-customize__workspace" ref={builderWorkspace}>
                    <div
                        className="keyboard-customize__stage"
                        ref={stage}
                        tabIndex={-1}
                        aria-label={isKeyboard ? "3D 키보드 체험 화면" : "3D 상품 보기"}
                        onKeyDown={event => {
                            if (event.key === "Escape" && capture) captureButton.current?.focus();
                        }}
                    >
                        {status && (
                            <div className="keyboard-customize__poster">
                                <img src={preview?.poster || product.image} alt={preview?.alt || product.title} />
                                <p role="status">{status}</p>
                            </div>
                        )}
                        {preview?.sample && <p className="keyboard-customize__sample">BlackWidow V4 Pro 샘플 모델</p>}
                    </div>
                    {isKeyboard && <div className="keyboard-customize__aside">
                        {(!builder || studioLayout) && <button
                            type="button"
                            className="keyboard-customize__toggle"
                            aria-expanded={panelOpen}
                            aria-controls="keyboard-product-panel"
                            onClick={() => setPanelOpen(open => !open)}
                        >
                            {panelOpen ? "옵션 닫기" : "커스텀하기"}
                        </button>}
                        <aside className="keyboard-customize__panel" id="keyboard-product-panel" hidden={builder && !isPc ? false : !panelOpen}>
                            <KeyboardEditorOptions key={editorReset} layout={layout} compactLayout={compactLayout} initialFeel={feel ?? "tactile"}
                                onLayout={builder ? index => {
                                    if (index !== layout) void navigate(getKeyboardBuilderPath(builderLayoutModels[index]), { state: { keepScroll: true } });
                                } : undefined}
                                canLight={canChangeLighting} onFeel={value => { previewFeel.current = value; }}
                                onSound={() => scene.current?.previewSound()} onAppearance={applyAppearance} onLighting={applyLighting}
                                onReset={reset} onAdd={addKeyboard} />
                        </aside>
                    </div>}
                </div>
                <div className="keyboard-customize__toolbar" ref={toolbar}>
                    <div className="keyboard-customize__views" aria-label="보기 각도">
                        {(builder ? builderViews : views).map(angle => (
                            <button key={angle.id} type="button" disabled={!ready} aria-pressed={view === angle.id} onClick={() => changeView(angle.id)}>
                                {angle.label}
                            </button>
                        ))}
                    </div>
                    <span className="keyboard-customize__key-status" role="status">
                        {lastKey ? `입력 · ${lastKey}` : ""}
                    </span>
                    <div className="keyboard-customize__actions">
                        {!builder && <button type="button" onClick={reset}>초기화</button>}
                        {builder && <button type="button" disabled={!ready} onClick={() => scene.current?.previewSound()}>타건음 듣기</button>}
                        {isKeyboard && <button type="button" ref={captureButton} disabled={!canType} aria-pressed={capture} onClick={() => scene.current?.setCapture(!capture)}>
                            {capture ? "입력 체험 종료" : "키 입력 체험"}
                        </button>}
                    </div>
                </div>
            </div>
            {editorToast && <InlineToast floating text={editorToast} onClose={() => setEditorToast("")}
                action={editorToast.includes("담았습니다") ? <Link to="/cart">장바구니 보기</Link> : undefined} />}
        </section>
    );
}

// 모바일(699 이하) 안내: 커스터마이징은 PC 전용 · 헤더 푸터는 그대로 · 아래 홈으로 돌아가기
function CustomizeUnavailable() {
    return (
        <section className="product-customize-unavailable" aria-label="커스터마이징 안내">
            <img className="product-customize-unavailable__art" src={customizeImages.unavailable} alt="" width={130} height={130} />
            <p>모바일에서는 <strong>지원하지 않는 기능</strong>입니다.</p>
            <p><strong>PC버전</strong>을 이용해주세요.</p>
            <Link to="/" className="btn btn--primary product-customize-unavailable__home">홈으로 돌아가기</Link>
        </section>
    );
}

export function ProductCustomize() {
    const { category, productId } = useParams();
    const builder = Boolean(useMatch("/info/promotion/custom/editor/keyboards/:productId"));
    const isPhone = useMediaQuery("(max-width: 699px)");
    if (isPhone) return <CustomizeUnavailable />;
    const product = /^\d+$/.test(productId ?? "") ? getProductById(Number(productId)) : undefined;
    if (builder && !keyboardBuilderProductIds.some(id => id === product?.id)) {
        return <Navigate to={keyboardBuilderPath} replace />;
    }
    // 마우스 · 마우스 패드 커스텀 (Razer Customs · Orochi V2 · Gigantus V2)
    const custom = product && product.category === category ? getCustomConfig(product) : undefined;
    if (!builder && product && custom) return <CustomStudio key={product.id} product={product} config={custom} />;
    if (!product || product.category !== category || !isKeyboardProduct(product) || !getProductPreview(product)) {
        return <section className="keyboard-customize"><h1>3D로 볼 수 있는 상품을 찾을 수 없어요.</h1><Link to="/search">전체 상품 보기</Link></section>;
    }
    return <ProductViewer key={`${product.id}:${builder}`} product={product} builder={builder} />;
}
