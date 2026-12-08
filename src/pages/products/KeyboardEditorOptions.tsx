import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { KeyboardAppearance, KeyboardLighting, SwitchFeel } from "./keyboardScene";

const assets = "/images/customs/editor-tools";
const sections = ["기본 구성", "디자인", "조명"] as const;
const switches = [
    { name: "Green", feel: "clicky", copy: "Clicky", image: "green" },
    { name: "Yellow", feel: "linear", copy: "Linear", image: "yellow" },
    { name: "Orange", feel: "tactile", copy: "Tactile", image: "orange" },
] as const;
const colors = ["#222222", "#e2e7e9", "#a3a3a3", "#ce9b97", "#aeff00", "#e6ed67", "#42c8df", "#00cce2", "#ff9022"];
const keyColors = ["#555555", "#a4773c", "#ad5a59", "#416633", "#3d7d8a", "#38588a", "#73538e", "#96586f", "#985b32",
    "#939ba0", "#c0b7a2", "#bbc1c6", "#567e66", "#a99965", "#49738e"];
const effects = ["Static", "Gradient", "Wave", "Breathing", "Reactive", "Off"] as const;
const effectColors = {
    Static: "#aeff00",
    Gradient: "#aeff00",
    Wave: "#04b9da",
    Breathing: "#04b9da",
    Reactive: "#ab39cf",
};
const lightingColors = [...new Set([...colors, ...Object.values(effectColors)])];
const imageActions = [
    ["자르기", "crop"], ["회전", "art-rotate"], ["확대", "zoom"], ["삭제", "trash"],
] as const;
const defaultAppearance: KeyboardAppearance = { profile: 1, tilt: 0, ink: "#eeeeee" };
const defaultLighting: KeyboardLighting = { effect: "Static", color: "#aeff00", brightness: 80, speed: 50, direction: 1 };

type Props = {
    layout: number;
    compactLayout?: string;
    onLayout?: (layout: number) => void;
    initialFeel: SwitchFeel;
    canLight: boolean;
    onFeel: (feel: SwitchFeel) => void;
    onSound: () => void;
    onAppearance: (value: KeyboardAppearance) => void;
    onLighting: (value: KeyboardLighting | null) => void;
    onReset: () => void;
    onAdd: () => void;
};

export function KeyboardEditorOptions({ layout, compactLayout, onLayout, initialFeel, canLight, onFeel, onSound, onAppearance, onLighting, onReset, onAdd }: Props) {
    const layouts = ["Full Size", "Tenkeyless", compactLayout ?? (onLayout ? "60% Compact" : "75% Compact")];
    const [section, setSection] = useState(0);
    const [personal, setPersonal] = useState(false);
    const [customColor, setCustomColor] = useState(false);
    const [appearance, setAppearance] = useState(defaultAppearance);
    const [lighting, setLighting] = useState(defaultLighting);
    const [feel, setFeel] = useState(initialFeel);
    const [uploadError, setUploadError] = useState("");

    const uploadId = useRef(0);
    useEffect(() => { onAppearance(appearance); }, [appearance, onAppearance]);

    const applyAppearance = (value: Partial<KeyboardAppearance>) => {
        const next = { ...appearance, ...value };
        setAppearance(next);

    };
    const editImage = (action: (typeof imageActions)[number][1]) => {
        switch (action) {
            case "crop": applyAppearance({ artworkCrop: !appearance.artworkCrop }); break;
            case "art-rotate": applyAppearance({ artworkAngle: ((appearance.artworkAngle ?? 0) + 90) % 360 }); break;
            case "zoom": applyAppearance({ artworkZoom: (appearance.artworkZoom ?? 1) === 2 ? 1 : 2 }); break;
            case "trash":
                uploadId.current += 1;
                applyAppearance({ artwork: undefined, artworkZoom: 1, artworkAngle: 0, artworkCrop: false });
                break;
        }
    };
    const applyLighting = (value: Partial<KeyboardLighting>) => {
        const next = { ...lighting, ...value };
        setLighting(next);
        onLighting(next);
    };
    const selectEffect = (effect: KeyboardLighting["effect"]) => {
        if (effect === lighting.effect) return;
        applyLighting(effect === "Off" ? { effect } : { effect, color: effectColors[effect] });
    };
    const selectDesignColor = (part: "body" | "keys", color: string) => {
        applyAppearance({ [part]: color });
        if (onLayout) applyLighting({ color });
    };
    const reset = () => {
        uploadId.current += 1;
        setSection(0);
        setPersonal(false);
        setCustomColor(false);
        setAppearance(defaultAppearance);
        setLighting(defaultLighting);
        setFeel(initialFeel);
        setUploadError("");
        onFeel(initialFeel);

        onLighting(null);
        onReset();
    };
    const title = section === 1 && personal ? "키캡 직접 꾸미기"
        : section === 1 && customColor ? "색상 직접 선택" : sections[section];
    const summary = section === 0 ? [layouts[layout], switches.find(item => item.feel === feel)?.name,
        ["Cherry", "OEM", "SA"][appearance.profile === 1 ? 0 : appearance.profile === 1.12 ? 1 : 2]].join(" · ")
        : section === 1 ? personal ? appearance.text || "각인 미리보기" : "본체·키캡 디자인"
        : lighting.effect + " · 밝기 " + lighting.brightness + "%";

    return <div className="studio-editor">
        <div className="studio-editor__nav" role="group" aria-label="키보드 편집 메뉴">
            <span className="studio-device-label">키보드</span>
            {sections.map((name, index) => <button type="button" key={name} aria-pressed={index === section}
                onClick={() => { setSection(index); setPersonal(false); setCustomColor(false); }}>{name}</button>)}
        </div>
        <div className="studio-editor__body">
            <h2>{title}</h2>
            {section === 0 && <>
                <div className="studio-option-block">
                    <p>키보드 배열</p>
                    <div className="studio-option-row studio-key-layouts" role="group" aria-label="현재 상품의 키보드 배열">
                        {layouts.map((name, index) => <button type="button" key={name} disabled={!onLayout && index !== layout} aria-pressed={index === layout}
                            onClick={() => onLayout?.(index)} title={onLayout || index === layout ? name : "선택한 상품에서 제공하지 않는 배열"}>
                            <img src={`${assets}/layout-${index + 1}.svg`} alt="" />{name}
                        </button>)}
                    </div>
                </div>
                <div className="studio-option-block">
                    <div className="studio-editor__line"><p>스위치</p><button type="button" onClick={onSound}>타건음 듣기</button></div>
                    <div className="studio-option-row studio-key-switches" role="group" aria-label="체험용 스위치">
                        {switches.map(item => <button type="button" key={item.feel} aria-pressed={feel === item.feel}
                            onClick={() => { setFeel(item.feel); onFeel(item.feel); }}>
                            <img src={`${assets}/switch-${item.image}.png`} alt="" />
                            <span>{item.name}<small>{item.copy}</small></span>
                        </button>)}
                    </div>
                </div>
                <div className="studio-editor__split">
                    <div><p>키캡 높이</p><div className="studio-option-row" role="group" aria-label="키캡 높이">
                        {[1, 1.12, 1.25].map((value, i) => <button type="button" key={value} aria-pressed={appearance.profile === value}
                            onClick={() => applyAppearance({ profile: value })}>{["Cherry", "OEM", "SA"][i]}</button>)}
                    </div></div>
                    <div><p>키보드 기울기</p><div className="studio-option-row" role="group" aria-label="키보드 기울기">
                        {[0, 6, 9].map((value, i) => <button type="button" key={value} aria-pressed={appearance.tilt === value}
                            onClick={() => applyAppearance({ tilt: value })}>{["0° 기본", "6° 중간", "9° 높음"][i]}</button>)}
                    </div></div>
                </div>
            </>}
            {section === 1 && (personal ? <div className="studio-editor__split studio-lettering">
                <div><p>이미지 업로드</p>
                    <label className="studio-upload">
                        <img src={assets + "/upload.svg"} alt="" />
                        <span>이미지 업로드<small>PNG / JPG</small></span>
                        <input aria-label="이미지 업로드" type="file" accept="image/png,image/jpeg" onChange={event => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (!file) return;
                        if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 5 * 1024 * 1024) {
                            setUploadError("5MB 이하 PNG 또는 JPG 이미지를 선택해 주세요.");
                            return;
                        }
                        setUploadError("");
                        const reader = new FileReader();
                        const id = ++uploadId.current;
                        reader.onload = () => {
                            if (id !== uploadId.current) return;
                            setAppearance(current => ({ ...current, artwork: String(reader.result) }));
                        };
                        reader.onerror = () => { if (id === uploadId.current) setUploadError("이미지를 읽지 못했어요."); };
                        reader.readAsDataURL(file);
                    }} />
                </label>
                <div className="studio-option-row studio-upload__actions" role="group" aria-label="키캡 이미지 편집">
                    {imageActions.map(([label, icon]) => <button type="button" key={icon} aria-label={label} title={label}
                        disabled={!appearance.artwork} onClick={() => editImage(icon)}><img src={assets + "/" + icon + ".svg"} alt="" /></button>)}
                </div>
                {uploadError && <p role="alert">{uploadError}</p>}</div>
                <div><label>문구·각인<input value={appearance.text ?? ""} maxLength={12} placeholder="ESC"
                    onChange={event => applyAppearance({ text: event.target.value })} /></label>
                    <p>문구 색상</p><div className="studio-color-grid">
                        {["#eeeeee", ...colors].map(color => <button type="button" key={color} aria-label={color}
                            aria-pressed={appearance.ink === color} style={{ "--swatch": color } as CSSProperties} onClick={() => applyAppearance({ ink: color })} />)}
                    </div>
                </div>
            </div> : <>
                <div className="studio-option-block">
                    <div className="studio-editor__line"><p>본체 색상</p><button type="button" onClick={() => setCustomColor(!customColor)}>직접 색상 선택</button></div>
                    <div className="studio-color-grid" role="group" aria-label="본체 색상">
                        {colors.map(color => <button type="button" key={color} aria-label={color} aria-pressed={(appearance.body ?? colors[0]) === color}
                            style={{ "--swatch": color } as CSSProperties} onClick={() => selectDesignColor("body", color)} />)}
                    </div>
                    {customColor && <label className="studio-editor__color">직접 색상 선택
                        <input type="color" value={appearance.body ?? colors[0]} onChange={event => selectDesignColor("body", event.target.value)} />
                    </label>}
                </div>
                <div className="studio-option-block">
                    <div className="studio-editor__line"><p>키캡 디자인</p><button type="button" onClick={() => setPersonal(true)}>직접 꾸미기</button></div>
                    <div className="studio-color-grid studio-keycaps" role="group" aria-label="키캡 디자인">
                        {keyColors.map((color, index) => <button type="button" key={color} aria-label={`키캡 디자인 ${index + 1}`}
                            aria-pressed={(appearance.keys ?? keyColors[0]) === color} onClick={() => selectDesignColor("keys", color)}>
                            <img src={`${assets}/cap-${index + 1}.svg`} alt="" />
                        </button>)}
                    </div>
                </div>
            </>)}
            {section === 2 && (canLight ? <>
                <div className="studio-option-block"><p>조명 효과</p>
                    <div className="studio-option-row studio-light-effects" role="group" aria-label="조명 효과">
                        {effects.map(effect => <button key={effect} type="button" data-effect={effect} aria-pressed={lighting.effect === effect}
                            onClick={() => selectEffect(effect)}><span aria-hidden="true" />{effect}</button>)}
                    </div>
                </div>
                <fieldset className="studio-light-settings" disabled={lighting.effect === "Off"} aria-label="조명 설정">
                    {onLayout && <div className="studio-option-block">
                        <p>조명 색상</p>
                        <div className="studio-color-grid" role="group" aria-label="조명 색상 프리셋">
                            {lightingColors.map(color => <button type="button" key={color} aria-label={color}
                                aria-pressed={lighting.color === color} style={{ "--swatch": color } as CSSProperties}
                                onClick={() => applyLighting({ color })} />)}
                        </div>
                    </div>}
                    <div className="studio-editor__split">
                        <label className="studio-editor__color">조명 색상<input type="color" value={lighting.color}
                            onChange={event => applyLighting({ color: event.target.value })} /></label>
                        <div className="studio-editor__ranges">
                            <label>밝기 <span>{lighting.brightness}%</span><input type="range" min={0} max={100} value={lighting.brightness}
                                onChange={event => applyLighting({ brightness: event.target.valueAsNumber })} /></label>
                            <label>속도 <span>{lighting.speed}%</span><input type="range" min={0} max={100} value={lighting.speed}
                                onChange={event => applyLighting({ speed: event.target.valueAsNumber })} /></label>
                            <div className="studio-option-row" role="group" aria-label="조명 방향">
                                {([1, -1, 0] as const).map((direction, index) => <button type="button" key={direction}
                                    aria-label={["오른쪽", "왼쪽", "위쪽"][index]} aria-pressed={lighting.direction === direction}
                                    onClick={() => applyLighting({ direction })}>{["→", "←", "↑"][index]}</button>)}
                            </div>
                        </div>
                    </div>
                </fieldset>
            </> : <p>이 제품은 조명 변경을 지원하지 않아요.</p>)}
        </div>
        <div className="studio-editor__footer">
            <span>{summary}</span>
            <button type="button" onClick={reset}>초기화</button>
            <button className="studio-editor__primary" type="button" onClick={() => {
                if (section === 2) onAdd();
                else { setPersonal(false); setCustomColor(false); setSection(section + 1); }
            }}>{section === 0 ? "디자인 설정" : section === 1 ? "조명 설정" : "장바구니 담기"}</button>
        </div>
    </div>;
}
