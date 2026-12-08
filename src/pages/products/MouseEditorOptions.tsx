import { useState, type CSSProperties } from "react";
import { mouseFinishes, type MouseSticker } from "../../data/customData";

const stickerNames = [
    "검정 방사형", "초록 방사형", "흰색 방사형", "폭발", "경고", "WEW", "ON", "REKT",
    "기호", "검정 궤도", "초록 궤도", "말풍선", "흰색 별", "초록 별", "HAX", "X",
    "WASD", "READY UP", "ESPORTS ELITE", "TEAM RAZER", "GL HF", "혀", "ELITE", "#1",
];

export function MouseFinishOptions({ finish, onChange }: { finish: number | undefined; onChange: (index: number) => void }) {
    return (
        <div className="custom-studio__swatches" role="group" aria-label="색상 선택">
            {mouseFinishes.map(([label, start, end], index) => (
                <button key={label} type="button" aria-label={label} title={label} aria-pressed={finish === index}
                    style={{ "--swatch": end ? `linear-gradient(${start}, ${end})` : start } as CSSProperties}
                    onClick={() => onChange(index)} />
            ))}
        </div>
    );
}

const stickerActions = [
    { label: "축소", symbol: "↘", key: "scale", change: -0.04, min: 0.08, max: 0.44 },
    { label: "확대", symbol: "↗", key: "scale", change: 0.04, min: 0.08, max: 0.44 },
    { label: "왼쪽으로 회전", symbol: "↶", key: "rotation", change: -15, min: -360, max: 360 },
    { label: "오른쪽으로 회전", symbol: "↷", key: "rotation", change: 15, min: -360, max: 360 },
    { label: "아래로 이동", symbol: "⌄", key: "y", change: 0.035, min: 0.16, max: 0.88 },
    { label: "왼쪽으로 이동", symbol: "‹", key: "x", change: -0.035, min: 0.2, max: 0.8 },
    { label: "위로 이동", symbol: "⌃", key: "y", change: -0.035, min: 0.16, max: 0.88 },
    { label: "오른쪽으로 이동", symbol: "›", key: "x", change: 0.035, min: 0.2, max: 0.8 },
] as const;

export type MouseLettering = Pick<MouseSticker, "x" | "y" | "scale" | "rotation"> & {
    text: string;
    color: string;
    outline?: string;
};

function TransformButtons({ disabled, onChange }: {
    disabled: boolean;
    onChange: (action: (typeof stickerActions)[number]) => void;
}) {
    const icons = ["shrink", "expand", "rotate", "rotate", "direction", "direction", "direction", "direction"];
    return <div className="custom-studio__sticker-actions" role="group" aria-label="위치와 크기">
        {stickerActions.map((action, index) => <button key={action.label} type="button" aria-label={action.label}
            title={action.label} disabled={disabled} onClick={() => onChange(action)}>
            <img src={`/images/customs/editor-tools/${icons[index]}.svg`} alt="" data-transform={index} />
        </button>)}
    </div>;
}

function transform<T extends Pick<MouseSticker, "x" | "y" | "scale" | "rotation">>(item: T, action: (typeof stickerActions)[number]): T {
    const { key, change, min, max } = action;
    const value = item[key] + change;
    return { ...item, [key]: key === "rotation" ? value % 360 : Math.min(max, Math.max(min, value)) };
}

const textColors = ["#0a0a0a", "#ececec", "#8ae8bd", "#ace2f4", "#e2a4c0", "#fa5618",
    "#b9a2bf", "#f67366", "#cc6767", "#00cdea", "#ff9323", "#18d4e7"];

export function MouseTextOptions({ lettering, onChange }: { lettering: MouseLettering; onChange: (value: MouseLettering) => void }) {
    const [target, setTarget] = useState<"color" | "outline">("color");
    return <div className="studio-lettering">
        <label>문구 입력
            <input type="text" maxLength={24} placeholder="PLAYER 01" value={lettering.text}
                onChange={event => onChange({ ...lettering, text: event.target.value })} />
        </label>
        <div className="studio-lettering__controls">
            <div>
                <div className="studio-option-row" role="group" aria-label="문구 스타일">
                    <button type="button" aria-pressed={target === "color"} onClick={() => setTarget("color")}>문구 색상</button>
                    <button type="button" aria-pressed={target === "outline"} onClick={() => setTarget("outline")}>윤곽선</button>
                </div>
                <div className="studio-color-grid" role="group" aria-label={target === "color" ? "문구 색상" : "윤곽선 색상"}>
                    {textColors.map(color => <button key={color} type="button" aria-label={color} aria-pressed={lettering[target] === color}
                        style={{ "--swatch": color } as CSSProperties}
                        onClick={() => onChange({ ...lettering, [target]: color === lettering.outline && target === "outline" ? undefined : color })} />)}
                </div>
            </div>
            <div>
                <p>위치·크기</p>
                <TransformButtons disabled={!lettering.text.trim()} onChange={action => onChange(transform(lettering, action))} />
            </div>
        </div>
    </div>;
}

const patternOrder = [...Array.from({ length: 14 }, (_, i) => i + 1), 24, ...Array.from({ length: 9 }, (_, i) => i + 15)];
const logos = stickerNames.map((name, index) => ({ id: index + 1, name, src: `/images/customs/stickers/${index + 1}.webp` }));
const patterns = patternOrder.map((number, index) => ({
    id: 101 + index,
    name: `패턴 ${String(index + 1).padStart(2, "0")}`,
    src: `/images/customs/editor-tools/pattern-${number}.png`,
}));
const artworkGroups = {
    로고: logos,
    그래픽: logos.slice(8, 16).map((logo, i) => ({ ...logo, name: `그래픽 ${String(i + 1).padStart(2, "0")}` })),
    패턴: patterns,
};
type ArtworkGroup = keyof typeof artworkGroups;

export function MouseStickerOptions({ integrated, sticker, onChange }: {
    integrated: boolean;
    sticker?: MouseSticker;
    onChange: (sticker?: MouseSticker) => void;
}) {
    const [group, setGroup] = useState<ArtworkGroup>("로고");
    const entries = integrated ? artworkGroups[group] : logos;
    return (
        <>
            {integrated && <div className="studio-option-row" role="group" aria-label="스티커 유형">
                {(Object.keys(artworkGroups) as ArtworkGroup[]).map(item => <button key={item} type="button"
                    aria-pressed={group === item} onClick={() => setGroup(item)}>{item}</button>)}
            </div>}
            <div className="custom-studio__stickers" role="group" aria-label="스티커 선택">
                {entries.map(({ name, id, src }) => {
                    return (
                        <button key={id} type="button" aria-label={name} title={name} aria-pressed={sticker?.id === id}
                            onClick={() => onChange(sticker?.id === id ? undefined : { id, src, x: 0.5, y: 0.65, scale: 0.27, rotation: 0 })}>
                            <img src={src} alt="" />
                        </button>
                    );
                })}
            </div>
            {integrated && sticker && <div className="studio-selection">
                <img src={sticker.src} alt="" />
                <span>{entries.find(item => item.id === sticker.id)?.name ?? "선택한 장식"}</span>
                <button type="button" onClick={() => onChange()}>삭제</button>
            </div>}
            <TransformButtons disabled={!sticker} onChange={action => { if (sticker) onChange(transform(sticker, action)); }} />
        </>
    );
}
