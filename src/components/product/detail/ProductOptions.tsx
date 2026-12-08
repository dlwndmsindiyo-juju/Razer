import { useNavigate } from "react-router-dom";
import { collabs } from "../../../data/collabData";
import { findVariant } from "../../../data/productData";
import { largeOptionLabels, optionLabelNames, optionValueNames, swatchColors } from "../../../data/detailData";
import { exclusiveImages } from "../../../data/pageImages";
import type { Product } from "../../../types/product";

const won = (price?: number | null) => (price == null ? "가격 미정" : `${price.toLocaleString("ko-KR")}원`);
import { getVisibleProductOptions, layoutLabel } from "./productOptionsData";
const switchLabel = "키보드 스위치";
const switchCards: Record<string, { name: string; feel: string; image?: string }> = {
    "Razer™ 그린 스위치 - 택타일, 클릭키": { name: "그린 스위치", feel: "뚜렷한 걸림과 클릭음", image: "green" },
    "Razer™ 오렌지 스위치 - 택타일함 및 조용함": { name: "오렌지 스위치", feel: "뚜렷한 걸림과 조용한 타건음", image: "switch-orange" },
    "Razer™ 옐로우 스위치 - 부드럽고 조용함": { name: "옐로우 스위치", feel: "부드럽고 조용한 타건감", image: "switch-yellow" },
    "리니어 옵티컬 스위치 (빨간색)": { name: "리니어 옵티컬 스위치", feel: "걸림 없이 부드러운 타건감" },
    "클릭 방식 옵티컬 스위치 (보라색)": { name: "클릭 방식 옵티컬 스위치", feel: "뚜렷한 클릭감과 클릭음" },
};

// 지금 상품과의 가격 차이 (+ 96,000 원 · - 10,000 원 · 같으면 표시 안 함)
const priceDiff = (price?: number | null, base?: number | null) => {
    if (price == null || base == null || price === base) return null;
    const diff = price - base;
    return `${diff > 0 ? "+" : "-"} ${Math.abs(diff).toLocaleString("ko-KR")} 원`;
};

const isDesignOption = (label: string) => label.includes("색상");

const designCovers: Record<string, string> = {
    "honkai-star-rail": exclusiveImages.collabs.honkai,
    evangelion: exclusiveImages.collabs.evangelion,
    "wuthering-waves": exclusiveImages.collabs.wuthering,
    pompompurin: exclusiveImages.collabs.pompompurin,
    blackpink: exclusiveImages.collabs.blackpink,
};

function DesignSwatch({ value }: { value: string }) {
    const color = swatchColors[value];
    const collab = color ? undefined : collabs.find(({ match }) => match.test(value));
    const artwork = collab && (designCovers[collab.slug] ?? collab.cover ?? collab.hero);

    return <span className="pd-option-select__swatch" aria-hidden="true" style={color ? { backgroundColor: color } : undefined}>
        {artwork && <img src={artwork} alt="" loading="lazy" />}
    </span>;
}

function SwitchOptionIcon({ value }: { value: string }) {
    const image = Object.values(switchCards).find((card) => card.image && value.includes(card.name))?.image;
    return image ? <img className="pd-option-select__switch-icon"
        src={`/images/products/switches/${image}.webp`} alt="" /> : null;
}

export const ProductOptions = ({ product, selectOptions = false }: { product: Product; selectOptions?: boolean }) => {
    const navigate = useNavigate();
    const groups = getVisibleProductOptions(product);
    const selected = Object.fromEntries((product.selectedOptions ?? []).map((o) => [o.label, o.value]));

    return (
        <>
            {groups.map(({ label, values }) => {
                const isSwatch = isDesignOption(label);
                const isSwitch = label === switchLabel;
                const isLarge = largeOptionLabels.includes(label);
                const listClass = isSwatch ? "pd-option__swatches" : isSwitch ? "pd-option__switches" : isLarge ? "pd-option__buttons" : "pd-option__chips";
                const options = (
                    <ul className={selectOptions ? "pd-option-select__options" : listClass}>
                        {values.map((value) => {
                            const isActive = selected[label] === value;
                            const isLayout = label === layoutLabel;
                            const variant = isActive ? product : findVariant(product, label, value, isLayout);
                            const unavailable = isLayout && (!variant || variant.soldOut || variant.stockStatus === "outOfStock");
                            const color = swatchColors[value];
                            const switchCard = isSwitch ? switchCards[value] : undefined;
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
                                        className={`${selectOptions || isSwatch ? "pd-swatch" : isSwitch ? "pd-switch" : isLarge ? "pd-choice" : "pd-chip"} ${isActive ? "is-active" : ""}`}
                                        aria-pressed={isActive}
                                        aria-label={isSwatch ? `${value} · ${won(variant?.price)}` : undefined}
                                        title={isSwatch ? `${value} · ${won(variant?.price)}` : undefined}
                                        disabled={!variant || (!isActive && unavailable)}
                                        onClick={(event) => {
                                            const details = event.currentTarget.closest("details");
                                            if (selectOptions && details) {
                                                details.open = false;
                                                details.querySelector("summary")?.focus({ preventScroll: true });
                                            }
                                            select();
                                        }}
                                    >
                                        {selectOptions ? (
                                            <>
                                                {isSwatch && <DesignSwatch value={value} />}
                                                {isSwitch && <SwitchOptionIcon value={value} />}
                                                <span className="pd-option-select__label">{switchCard?.name ?? optionValueNames[value] ?? value}{unavailable && " · 품절"}</span>
                                                {isSwatch && diff && <span className="pd-option-select__price">{diff}</span>}
                                            </>
                                        ) : isSwatch ? (
                                            <>
                                                {/* 공식 사이트처럼 그 옵션 상품의 공식 이미지 · 이미지가 없을 때만 색으로 */}
                                                <span className="pd-swatch__thumb" style={!variant?.image && color ? { backgroundColor: color } : undefined}>
                                                    {variant?.image && <img src={variant.image} alt="" loading="lazy" />}
                                                </span>
                                                <span className="pd-swatch__name">{optionValueNames[value] ?? value}</span>
                                                {diff && <span className="pd-swatch__price">{diff}</span>}
                                            </>
                                        ) : switchCard ? (
                                            <>
                                                {switchCard.image && <img src={`/images/products/switches/${switchCard.image}.webp`} alt="" width={33} height={33} />}
                                                <strong>{switchCard.name}</strong>
                                                <span>{switchCard.feel}</span>
                                            </>
                                        ) : (
                                            <>{optionValueNames[value] ?? value}{unavailable && " · 품절"}</>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                );
                const currentValue = selected[label];

                return (
                    <section key={label} className="pd-option">
                        <h2 className="pd-option__title">{optionLabelNames[label] ?? label}</h2>
                        {selectOptions ? <details className="pd-option-select">
                            <summary>
                                {isSwatch && currentValue && <DesignSwatch value={currentValue} />}
                                {isSwitch && currentValue && <SwitchOptionIcon value={currentValue} />}
                                <span className="pd-option-select__label">{currentValue ? (isSwitch ? switchCards[currentValue]?.name : undefined) ?? optionValueNames[currentValue] ?? currentValue : "옵션 선택"}</span>
                            </summary>
                            {options}
                        </details> : options}
                    </section>
                );
            })}
        </>
    );
};
