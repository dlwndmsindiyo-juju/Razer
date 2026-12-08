// =========================================================
// Razer Customs (마우스 · 마우스 패드 커스텀) · https://www.razer.com/kr-kr/customs#/browse/razer
// 커스텀 가능한 제품만 상세 페이지에 "커스터마이징 시작" 버튼 → /products/:category/:id/customize
// 제품 이미지는 productData 의 기존 상품(색상 · 사이즈 · 에디션) 이미지를 그대로 사용
// =========================================================
import { getProductById } from "./productData.js";
import type { Product } from "../types/product";
import customCollections from "./customCollections.json" with { type: "json" };

export { customCollections };

export const customizationDesignFilters = [
    "전체", "RAZER", "커뮤니티", "라이프스타일", "아티스트", "콘텐츠 크리에이터", "시즌별", "직접 만들기",
] as const;

export const mouseFinishes = [
    ["라임 민트", "#fff5a2", "#76e9d8"], ["하늘 분홍", "#b8e7ff", "#ffcce0"], ["분홍 보라", "#ffc1dd", "#aaa1c2"],
    ["코랄", "#ff736b"], ["더스티 로즈", "#e46f70"], ["레드 오렌지", "#ff591c"],
    ["스카이 블루", "#49d5f0"], ["시안", "#00d7f4"], ["오렌지", "#ff8d1c"],
    ["민트", "#47ffc8"], ["라이트 그린", "#6df4ab"], ["앰버", "#ffc515"],
    ["틸", "#55a996"], ["그린", "#68bb70"], ["옐로", "#ffea00"],
] as const;

export type MouseSticker = { id: number; src: string; x: number; y: number; scale: number; rotation: number };

export interface CustomArtwork {
    id: string;
    label: string;
    thumbnail: string;
    texture: string;
}

function artworkLabel(collection: string, filename: string) {
    const name = filename
        .replace(/^\d+[a-z]?[_ -]+/i, "")
        .replace(/(?:^|[ _-])(?:Gigantus[ _-]*V2|Orochi[ _-]*V2)(?:[ _-]+(?:XXL|Medium|Large|M|L|Top[ _-]*Shell))?(?=$|[ _-])/i, " ")
        .replace(/\bCustoms\b/gi, " ")
        .replace(/_/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/\s+/g, " ")
        .trim();
    const duplicate = name.toLowerCase().startsWith(collection.toLowerCase());
    const variant = (duplicate ? name.slice(collection.length) : name)
        .replace(/^[\s-]+/, "")
        .replace(/^D(\d+)$/i, "디자인 $1");
    return variant ? `${collection} · ${variant}` : collection;
}

export async function getCustomArtwork(option: string, collectionName?: string): Promise<CustomArtwork[]> {
    const { default: catalog } = await import("./customArtwork.json");
    const products: Record<string, string[]> = catalog.products;
    const artworks: Record<string, CustomArtwork> = catalog.artworks;
    const choices = new Map<string, CustomArtwork>();
    for (const collection of customCollections) {
        if (collectionName && collection.name !== collectionName) continue;
        const options: Record<string, { editorId: string }> = collection.options;
        for (const id of products[options[option]?.editorId] ?? []) {
            if (choices.has(id)) continue;
            const artwork = artworks[id];
            choices.set(id, { ...artwork, label: artworkLabel(collection.label, artwork.label) });
        }
    }
    return [...choices.values()];
}

export interface CustomChoice {
    key: string;
    label: string;
    productId: number; // 미리보기 이미지를 가져올 상품
    note?: string; // 사이즈 치수 등
    price?: number;
    image?: string;
    texture?: string;
}

interface CustomBase {
    key: string;
    title: string;
    features: string[];
    link: string; // 공식 사이트 자세한 정보
    productIds: number[]; // 이 커스텀으로 이어지는 상품 (상세 페이지 버튼)
}

// 마우스: 본체 색상 + 교체용 탑 쉘 (선택)
export interface MouseCustom extends CustomBase {
    kind: "mouse";
    price: number;
    colors: CustomChoice[];
    topShell: {
        title: string;
        price: number;
        features: string[];
    };
}

// 마우스 패드: 사이즈 (가격) + 디자인
export interface PadCustom extends CustomBase {
    kind: "mousepad";
    sizes: CustomChoice[];
    designs: CustomChoice[];
}

export type CustomConfig = MouseCustom | PadCustom;

export const customConfigs: CustomConfig[] = [
    {
        key: "orochi-v2",
        kind: "mouse",
        title: "Razer Orochi V2",
        price: 141590,
        features: [
            "이동 중의 게이밍에도 원활한 컨트롤을 위한 초경량 디자인",
            "Razer™ HyperSpeed Wireless와 블루투스 2개의 무선 모드 지원",
            "오래 지속되는 성능을 위한 최대 950시간의 배터리 수명",
        ],
        link: "https://www.razer.com/kr-kr/gaming-mice/razer-orochi-v2",
        productIds: [2022, 2023, 2024],
        colors: [
            { key: "black", label: "블랙", productId: 2022 },
            { key: "white", label: "화이트", productId: 2023 },
            { key: "quartz", label: "Quartz", productId: 2024 },
        ],
        topShell: {
            title: "Razer Orochi V2 Top Shell",
            price: 31490,
            features: [
                "교체 가능하고 설치 및 제거가 용이함",
                "내구성 높은 폴리카보네이트 재료로 마모, 찢어짐에 대한 강한 내구성",
            ],
        },
    },
    {
        key: "gigantus-v2",
        kind: "mousepad",
        title: "Razer Gigantus V2",
        features: [
            "부드러운 질감의 초극세 직조 표면",
            "픽셀 수준의 정확성을 갖춘 타게팅 및 트래킹",
            "모든 마우스 감도 및 모든 센서에 최적화",
        ],
        link: "https://www.razer.com/kr-kr/gaming-mouse-mats/razer-gigantus-v2",
        productIds: [3032, 3030, 3031],
        // 가격은 사이즈별 상품 가격 (productData)
        sizes: [
            { key: "M", label: "M", productId: 3032, note: "360 x 275 x 3 mm", price: 62900, image: "/images/customs/gigantus-v2.png" },
            { key: "L", label: "L", productId: 3030, note: "450 x 400 x 3 mm", price: 70760 },
            { key: "XXL", label: "XXL", productId: 3031, note: "940 x 410 x 3 mm", price: 94350 },
        ],
        designs: [
            { key: "black", label: "블랙", productId: 3030 },
        ],
    },
];

// 이 상품이 커스텀 가능한지 (상세 페이지 버튼 · 커스텀 페이지)
export const getCustomConfig = (product: Product) => customConfigs.find((config) => config.productIds.includes(product.id));

export const getCustomPath = (product: Product) => `/products/${product.category}/${product.id}/customize`;
export const getPromotionCustomPath = (product: Product) => `/info/promotion/custom/editor/${product.category}/${product.id}`;

// 선택지의 대표 이미지 · 갤러리 (상품이 없으면 빈 값)
export const choiceImage = (choice: CustomChoice) => choice.image ?? getProductById(choice.productId)?.image ?? "";
export const choiceGallery = (choice: CustomChoice) => {
    const product = getProductById(choice.productId);
    return [...new Set([choiceImage(choice), ...(product?.gallery ?? [])].filter(Boolean))];
};

// 장바구니용 고유 번호 (일반 상품 id 와 겹치지 않게 900000 대 · 같은 구성은 같은 번호)
export const customCartId = (parts: string[]) => {
    let hash = 0;
    for (const char of parts.join("|")) hash = (hash * 31 + char.charCodeAt(0)) % 90000;
    return 900000 + hash;
};
