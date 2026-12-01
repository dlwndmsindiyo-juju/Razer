// =========================================================
// Razer Customs (마우스 · 마우스 패드 커스텀) · https://www.razer.com/kr-kr/customs#/browse/razer
// 커스텀 가능한 제품만 상세 페이지에 "커스터마이징 시작" 버튼 → /products/:category/:id/customize
// 제품 이미지는 productData 의 기존 상품(색상 · 사이즈 · 에디션) 이미지를 그대로 사용
// =========================================================
import { getProductById } from "./productData";
import type { Product } from "../types/product";

export interface CustomChoice {
    key: string;
    label: string;
    productId: number; // 미리보기 이미지를 가져올 상품
    note?: string; // 사이즈 치수 등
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
        designs: CustomChoice[];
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
            designs: [
                { key: "black", label: "블랙", productId: 2022 },
                { key: "white", label: "화이트", productId: 2023 },
                { key: "quartz", label: "Quartz", productId: 2024 },
                { key: "roblox", label: "Roblox", productId: 2079 },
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
            { key: "M", label: "M", productId: 3032, note: "360 x 275 x 3 mm" },
            { key: "L", label: "L", productId: 3030, note: "450 x 400 x 3 mm" },
            { key: "XXL", label: "XXL", productId: 3031, note: "940 x 410 x 3 mm" },
        ],
        designs: [
            { key: "black", label: "블랙", productId: 3030 },
            { key: "hello-kitty", label: "Hello Kitty and Friends", productId: 3039 },
            { key: "pompompurin", label: "Pompompurin", productId: 3040 },
            { key: "blackpink", label: "BLACKPINK", productId: 3041 },
            { key: "evangelion", label: "Evangelion (EVA-01)", productId: 3042 },
            { key: "minecraft", label: "Minecraft", productId: 3043 },
            { key: "wuthering-waves", label: "Wuthering Waves", productId: 3044 },
            { key: "zenless-zone-zero", label: "Zenless Zone Zero", productId: 3045 },
            { key: "counter-strike-2", label: "Counter-Strike 2", productId: 3046 },
            { key: "keith-haring", label: "Keith Haring", productId: 3047 },
            { key: "esl-gaming", label: "ESL Gaming", productId: 3048 },
        ],
    },
];

// 이 상품이 커스텀 가능한지 (상세 페이지 버튼 · 커스텀 페이지)
export const getCustomConfig = (product: Product) => customConfigs.find((config) => config.productIds.includes(product.id));

export const getCustomPath = (product: Product) => `/products/${product.category}/${product.id}/customize`;

// 선택지의 대표 이미지 · 갤러리 (상품이 없으면 빈 값)
export const choiceImage = (choice: CustomChoice) => getProductById(choice.productId)?.image ?? "";
export const choiceGallery = (choice: CustomChoice) => {
    const product = getProductById(choice.productId);
    return product ? [...new Set([product.image, ...(product.gallery ?? [])])] : [];
};

// 장바구니용 고유 번호 (일반 상품 id 와 겹치지 않게 900000 대 · 같은 구성은 같은 번호)
export const customCartId = (parts: string[]) => {
    let hash = 0;
    for (const char of parts.join("|")) hash = (hash * 31 + char.charCodeAt(0)) % 90000;
    return 900000 + hash;
};
