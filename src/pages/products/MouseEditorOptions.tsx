import type { CSSProperties } from "react";

export const mouseFinishes = [
    ["라임 민트", "#fff5a2", "#76e9d8"], ["하늘 분홍", "#b8e7ff", "#ffcce0"], ["분홍 보라", "#ffc1dd", "#aaa1c2"],
    ["코랄", "#ff736b"], ["더스티 로즈", "#e46f70"], ["레드 오렌지", "#ff591c"],
    ["스카이 블루", "#49d5f0"], ["시안", "#00d7f4"], ["오렌지", "#ff8d1c"],
    ["민트", "#47ffc8"], ["라이트 그린", "#6df4ab"], ["앰버", "#ffc515"],
    ["틸", "#55a996"], ["그린", "#68bb70"], ["옐로", "#ffea00"],
] as const;

const stickerNames = [
    "검정 방사형", "초록 방사형", "흰색 방사형", "폭발", "경고", "WEW", "ON", "REKT",
    "기호", "검정 궤도", "초록 궤도", "말풍선", "흰색 별", "초록 별", "HAX", "X",
    "WASD", "READY UP", "ESPORTS ELITE", "TEAM RAZER", "GL HF", "혀", "ELITE", "#1",
];

export type MouseSticker = { id: number; src: string; x: number; y: number; scale: number; rotation: number };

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

export function MouseStickerOptions({ sticker, onChange }: { sticker?: MouseSticker; onChange: (sticker?: MouseSticker) => void }) {
    return (
        <>
            <div className="custom-studio__stickers" role="group" aria-label="스티커 선택">
                {stickerNames.map((name, index) => {
                    const id = index + 1;
                    const src = `/images/customs/stickers/${id}.webp`;
                    return (
                        <button key={id} type="button" aria-label={name} title={name} aria-pressed={sticker?.id === id}
                            onClick={() => onChange(sticker?.id === id ? undefined : { id, src, x: 0.5, y: 0.65, scale: 0.27, rotation: 0 })}>
                            <img src={src} alt="" />
                        </button>
                    );
                })}
            </div>
            <div className="custom-studio__sticker-actions" role="group" aria-label="스티커 위치와 크기">
                {stickerActions.map(({ label, symbol, key, change, min, max }) => (
                    <button key={label} type="button" aria-label={label} title={label} disabled={!sticker}
                        onClick={() => {
                            if (!sticker) return;
                            const value = sticker[key] + change;
                            onChange({ ...sticker, [key]: key === "rotation" ? value % 360 : Math.min(max, Math.max(min, value)) });
                        }}>{symbol}</button>
                ))}
            </div>
        </>
    );
}
