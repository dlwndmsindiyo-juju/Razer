import { getOptionGroups } from "../../../data/productData";
import { hiddenOptionLabels } from "../../../data/detailData";
import type { Product } from "../../../types/product";

export const layoutLabel = "키보드 레이아웃";
const standardLayouts = ["미국 배치", "한국 레이아웃"];

// 색상 / 디자인(동그라미) · 모델 등(버튼) 옵션 선택 → 같은 모델의 다른 상품 페이지로 이동
export const getVisibleProductOptions = (product: Product) =>
    getOptionGroups(product).map((group) =>
        group.label === layoutLabel && group.values.some((value) => standardLayouts.includes(value))
            ? { ...group, values: [...new Set([...group.values, ...standardLayouts])] }
            : group,
    ).filter(
        (group) => !hiddenOptionLabels.includes(group.label) && group.values.length > 1,
    );
