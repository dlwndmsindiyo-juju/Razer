export function mountCustomStudio(
    host: HTMLDivElement,
    options: {
        kind: "mouse" | "mousepad"; color: string; size: string; shellOnly: boolean;
    },
): {
    setView: (index: number) => void;
    setTexture: (url: string | undefined, design: string, notify: (status: "ready" | "error") => void) => Promise<void>;
    dispose: () => void;
};
