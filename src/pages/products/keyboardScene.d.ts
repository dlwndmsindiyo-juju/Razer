export type ViewAngle = "hero" | "top" | "left" | "right";
export type SwitchFeel = "tactile" | "clicky" | "linear";

export type KeyboardAppearance = {
    body?: string; keys?: string; profile: number; tilt: number; ink: string; text?: string;
    artwork?: string; artworkAngle?: number; artworkZoom?: number; artworkCrop?: boolean;
};

export type KeyboardLighting = {
    effect: "Static" | "Gradient" | "Wave" | "Breathing" | "Reactive" | "Off";
    color: string; brightness: number; speed: number; direction: -1 | 0 | 1;
};

export function mountKeyboardScene(
    stage: HTMLElement,
    modelUrl: string,
    options: {
        signal: AbortSignal;
        getFeel: () => SwitchFeel | undefined;
        lightingFallback?: "rainbow" | "lavender";
        edgeLighting?: boolean;
        builder?: boolean;
        modelId?: number;
        getSoundSrc?: () => string | undefined;
        lightColor?: string;
        onReady: (scene: {
            canType: boolean;
            canLight: boolean;
            setView: (view: ViewAngle) => void;
            setCapture: (enabled: boolean) => void;
            previewSound: () => void;
            setAppearance: (appearance: KeyboardAppearance) => void;
            setLightingOptions: (lighting: KeyboardLighting | null) => void;
        }) => void;
        onCapture: (enabled: boolean) => void;
        onKey: (label: string) => void;
        onError: (message: string) => void;
    },
): Promise<void>;

