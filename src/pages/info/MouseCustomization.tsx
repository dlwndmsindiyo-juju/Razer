import { useState } from "react";
import { Link } from "react-router-dom";
import { customCollections, customConfigs, customizationDesignFilters, getPromotionCustomPath } from "../../data/customData";
import { getProductById } from "../../data/productData";
import type { Product } from "../../types/product";

const collectionOrder = ["Pochacco", "Pompompurin", "My Melody and Kuromi", "Sabaton", "Squid Game", "Kuromi",
    "Borderlands 4", "Create your own", "Valentines 2024", "Ironmouse", "2XKO", "PaladinAmber", "My Melody",
    "Hello Kitty", "Xmas", "Razer", "Gudetama", "Cinnamoroll", "Community"];
const collections = collectionOrder.flatMap((name) => customCollections.filter((collection) => collection.name === name));
const productOptions = { mouse: "MICE:White", shell: "TOP_SHELL:Top Shell", pad: "MOUSE_MATS:Medium" } as const;
const padId = customConfigs.find((config) => config.kind === "mousepad")?.productIds[0];
const pad = padId ? getProductById(padId) : undefined;

export function MouseCustomization({ product, productType }: { product: Product; productType: keyof typeof productOptions }) {
    const [filter, setFilter] = useState<typeof customizationDesignFilters[number]>("전체");
    const [selectedName, setSelectedName] = useState(collections[0]?.name);
    const visible = collections.filter(({ category, options }) => (filter === "전체" || category === filter) && options[productOptions[productType]]);
    const selected = visible.find((collection) => collection.name === selectedName) ?? visible[0];
    const name = selected?.name;
    const studioProduct = productType === "pad" ? pad : product;
    const studioQuery = new URLSearchParams();
    if (name) studioQuery.set("collection", name);
    if (productType === "shell") studioQuery.set("mode", "shell");

    return (
        <div className="design-container mouse-customization customization-design-grid">
            <h1 className="design-heading">나만의 디자인을 찾아보세요</h1>
            <div className="mouse-customization__filters" role="group" aria-label="디자인 카테고리">
                {customizationDesignFilters.map((item) => (
                    <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
                ))}
            </div>
            {filter !== "직접 만들기" && (
                <ul className="mouse-customization__collections" aria-label="디자인 컬렉션">
                    {visible.map((collection) => (
                        <li key={collection.name}>
                            <button type="button" aria-pressed={selected === collection} onClick={() => setSelectedName(collection.name)}>
                                <img src={collection.logo} alt={collection.label} loading="lazy" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {selected && studioProduct && (
                <div className="mouse-customization__featured">
                    <img src={selected.background} alt={selected.label} width={1920} height={925} />
                    <Link className="btn btn--primary" to={{ pathname: getPromotionCustomPath(studioProduct), search: studioQuery.toString() }}>커스터마이징</Link>
                </div>
            )}
        </div>
    );
}
