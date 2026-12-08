import type { MouseLettering } from "./MouseEditorOptions";
import type { MouseSticker } from "../../data/customData";

export function mountCustomStudio(
    host: HTMLDivElement,
    options: {
        kind: "mouse" | "mousepad"; color: string; size: string; shellOnly: boolean;
    },
): {
    setView: (index: number) => void;
    testMouseInput: (part: "left-click" | "right-click" | "wheel" | "back" | "forward", scroll?: number) => void;
    setTexture: (
        url: string | undefined, design: string, notify: (status: "ready" | "error") => void,
        finish?: readonly string[], sticker?: MouseSticker, lettering?: MouseLettering,
    ) => Promise<void>;
    dispose: () => void;
};
