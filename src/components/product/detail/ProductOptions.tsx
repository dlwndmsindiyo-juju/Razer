import { useNavigate } from "react-router-dom";
import { findVariant, getOptionGroups } from "../../../data/productData";
import { hiddenOptionLabels, largeOptionLabels, optionLabelNames, optionValueNames, swatchColors } from "../../../data/detailData";
import type { Product } from "../../../types/product";

const won = (price?: number | null) => (price == null ? "가격 미정" : `${price.toLocaleString("ko-KR")}원`);
const layoutLabel = "키보드 레이아웃";
const standardLayouts = ["미국 배치", "한국 레이아웃"];

// 지금 상품과의 가격 차이 (+ 96,000 원 · - 10,000 원 · 같으면 표시 안 함)
const priceDiff = (price?: number | null, base?: number | null) => {
    if (price == null || base == null || price === base) return null;
    const diff = price - base;
    return `${diff > 0 ? "+" : "-"} ${Math.abs(diff).toLocaleString("ko-KR")} 원`;
};

// 색상 / 디자인(동그라미) · 모델 등(버튼) 옵션 선택 → 같은 모델의 다른 상품 페이지로 이동
export const getVisibleProductOptions = (product: Product) =>
    getOptionGroups(product).map((group) =>
        group.label === layoutLabel && group.values.some((value) => standardLayouts.includes(value))
            ? { ...group, values: [...new Set([...group.values, ...standardLayouts])] }
            : group,
    ).filter(
        (group) => !hiddenOptionLabels.includes(group.label) && group.values.length > 1,
    );

export const ProductOptions = ({ product }: { product: Product }) => {
    const navigate = useNavigate();
    const groups = getVisibleProductOptions(product);
    const selected = Object.fromEntries((product.selectedOptions ?? []).map((o) => [o.label, o.value]));

    return (
        <>
            {groups.map(({ label, values }) => {
                const isSwatch = label.includes("색상");
                const isLarge = largeOptionLabels.includes(label);
                const listClass = isSwatch ? "pd-option__swatches" : isLarge ? "pd-option__buttons" : "pd-option__chips";
                return (
                    <section key={label} className="pd-option">
                        <h2 className="pd-option__title">{optionLabelNames[label] ?? label}</h2>
                        <ul className={listClass}>
                            {values.map((value) => {
                                const isActive = selected[label] === value;
                                const isLayout = label === layoutLabel;
                                const variant = isActive ? product : findVariant(product, label, value, isLayout);
                                const unavailable = isLayout && (!variant || variant.soldOut || variant.stockStatus === "outOfStock");
                                const color = swatchColors[value];
                                const diff = priceDiff(variant?.price, product.price);
                                const select = () => {
                                    if (variant && variant.id !== product.id) {
                                        // 옵션만 바꾸는 이동은 스크롤 위치 유지
                                        navigate(`/products/${variant.category}/${variant.id}`, { replace: true, state: { keepScroll: true } });
                                    }
                                };

                                return (
                                    <li key={value}>
                                        <button
                                            type="button"
                                            className={`${isSwatch ? "pd-swatch" : isLarge ? "pd-choice" : "pd-chip"} ${isActive ? "is-active" : ""}`}
                                            aria-pressed={isActive}
                                            aria-label={isSwatch ? `${value} · ${won(variant?.price)}` : undefined}
                                            title={isSwatch ? `${value} · ${won(variant?.price)}` : undefined}
                                            disabled={!variant || (!isActive && unavailable)}
                                            onClick={select}
                                        >
                                            {isSwatch ? (
                                                <>
                                                    {/* 공식 사이트처럼 그 옵션 상품의 공식 이미지 · 이미지가 없을 때만 색으로 */}
                                                    <span className="pd-swatch__thumb" style={!variant?.image && color ? { backgroundColor: color } : undefined}>
                                                        {variant?.image && <img src={variant.image} alt="" loading="lazy" />}
                                                    </span>
                                                    <span className="pd-swatch__name">{optionValueNames[value] ?? value}</span>
                                                    {diff && <span className="pd-swatch__price">{diff}</span>}
                                                </>
                                            ) : (
                                                <>{optionValueNames[value] ?? value}{unavailable && " · 품절"}</>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                );
            })}
        </>
    );
};
