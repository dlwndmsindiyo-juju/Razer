import type { Product } from "../types/product";

// 카탈로그에 스위치 사양이 없는 협업 상품은 확인한 에디션별 축을 적용한다.
const collaborationSounds: Partial<Record<number, string>> = {
    1090: "mecha-membrane",
    1091: "mecha-membrane",
    1092: "mechanical-gen2-green",
    1093: "optical-red",
    1094: "optical-red",
    1095: "mechanical-gen2-green",
};

export function getKeyboardSoundId(product: Product) {
    if (product.category !== "keyboards") return;

    const collaborationSound = collaborationSounds[product.id];
    if (collaborationSound) return collaborationSound;

    const specifications = product.technicalSpecifications?.flatMap(({ features }) =>
        features.filter(({ code }) => code === "switch-type").flatMap(({ values }) => values),
    );
    const selectedOptions = product.selectedOptions?.filter(({ label }) => /스위치|switch/i.test(label))
        .map(({ value }) => value);
    const switches = [...(selectedOptions ?? []), ...(specifications ?? []), ...(product.specs?.switches ?? [])];
    if (!switches.length || switches.every((value) => /^(없음|none)$/i.test(value.trim()))) return;

    const switchText = switches.join(" ");
    const variant = product.title + " " + switchText;
    const lowProfile = /로우 프로파일|low.profile/i.test(switchText) || /low-profile/.test(product.series ?? "");
    if (/홀 (이펙트|효과)|hall effect|마그네틱/i.test(switchText)) return "hall-effect";
    if (/아날로그 옵티컬|analog optical/i.test(switchText)) {
        return lowProfile ? "low-analog-optical-gen2" : "analog-optical-gen2";
    }
    if (/옵티컬|optical/i.test(switchText)) {
        if (/보라색|클릭|purple|clicky/i.test(variant)) return "optical-purple";
        if (/빨간색|리니어|red|linear/i.test(variant)) return "optical-red";
        return;
    }
    if (/메카 멤브레인|mecha.membrane/i.test(switchText)) return "mecha-membrane";
    if (product.series === "joro" || /가위식|scissor/i.test(switchText)) return "scissor-membrane";
    if (/멤브레인|membrane/i.test(switchText)) return "silent-membrane";
    if (!/기계식|mechanical/i.test(switchText)) return;

    const color = /그린|\bgreen\b|클릭감/i.test(variant) ? "green"
        : /옐로우|\byellow\b|선형|리니어/i.test(variant) ? "yellow"
        : /오렌지|\borange\b|택타일|촉감/i.test(variant) ? "orange"
        : undefined;
    if (!color) return;
    if (lowProfile) return `low-mechanical-${color}`;
    if (/^blackwidow-v3(?:-|$)/.test(product.series ?? "")) {
        return color === "orange" ? undefined : `mechanical-gen2-${color}`;
    }
    if (/^blackwidow-v4(?:-|$)/.test(product.series ?? "") || /3세대/i.test(switchText)) {
        return `mechanical-gen3-${color}`;
    }
}

export function getKeyboardSoundSrc(product: Product) {
    const id = getKeyboardSoundId(product);
    return id ? `/sounds/keyboards/${id}.wav` : undefined;
}
