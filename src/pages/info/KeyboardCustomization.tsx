import { useState } from "react";
import { Link } from "react-router-dom";
import { findCollab, getCollabPath, isCollabOpen } from "../../data/collabData";
import { customizationDesignFilters } from "../../data/customData";
import { heroCustomizeProductId } from "../../data/homeData";
import { getKeyboardCustomizePath } from "../../data/keyboardPreview";
import { getProductById, productData } from "../../data/productData";

const assetPath = "/images/customize/keyboard";
type Filter = typeof customizationDesignFilters[number];

type KeyboardCollection = {
    slug: string;
    name: string;
    category: Filter;
    preview?: string;
    query?: string;
};

const collections: readonly KeyboardCollection[] = [
    { slug: "hello-kitty", name: "Hello Kitty and Friends", category: "라이프스타일", preview: "/images/customs/collections/hello-kitty.webp", query: "Hello Kitty" },
    { slug: "pubg", name: "PUBG: BATTLEGROUNDS", category: "RAZER", query: "PUBG" },
    { slug: "kuromi", name: "Kuromi", category: "라이프스타일" },
    { slug: "minecraft", name: "Minecraft", category: "RAZER" },
    { slug: "zenless-zone-zero", name: "Zenless Zone Zero", category: "RAZER", preview: assetPath + "/zenless-preview.webp" },
    { slug: "counter-strike-2", name: "Counter-Strike 2", category: "RAZER" },
    { slug: "blackpink", name: "BLACKPINK", category: "아티스트", preview: assetPath + "/hero-blackpink.webp" },
    { slug: "wuthering-waves", name: "Wuthering Waves", category: "RAZER", preview: assetPath + "/hero-wuthering-waves.webp" },
    { slug: "pompompurin", name: "Pompompurin", category: "라이프스타일" },
    { slug: "evangelion", name: "Evangelion (EVA-01)", category: "RAZER" },
    { slug: "honkai-star-rail", name: "Honkai: Star Rail", category: "RAZER", preview: assetPath + "/hero-honkai-star-rail.webp" },
];

const thumbnail = ({ slug }: KeyboardCollection) => assetPath + "/" + slug + (slug === "zenless-zone-zero" ? ".svg" : ".webp");
const editorProduct = getProductById(heroCustomizeProductId);
const editorPath = (editorProduct && getKeyboardCustomizePath(editorProduct))
    ?? productData.map(getKeyboardCustomizePath).find(Boolean);

export function KeyboardCustomization() {
    const [filter, setFilter] = useState<Filter>("전체");
    // 처음 · 필터를 바꿀 때는 목록 맨 처음 콜라보가 선택됨
    const [selectedSlug, setSelectedSlug] = useState(collections[0].slug);
    const building = filter === "직접 만들기";
    const visible = collections.filter((collection) => filter === "전체" || collection.category === filter);
    const selected = visible.find(({ slug }) => slug === selectedSlug) ?? visible[0];
    const collab = selected && findCollab(selected.slug);
    const preview = selected && (selected.preview ?? collab?.hero ?? thumbnail(selected));
    const collectionPath = selected && (isCollabOpen(collab)
        ? getCollabPath(collab.slug)
        : "/search?" + new URLSearchParams({ q: selected.query ?? selected.name }).toString());

    return (
        <div className="design-container mouse-customization keyboard-customization customization-design-grid">
            <h1 className="design-heading">나만의 디자인을 찾아보세요</h1>
            <div className="mouse-customization__filters" role="group" aria-label="키보드 디자인 카테고리">
                {customizationDesignFilters.map((item) => (
                    <button key={item} type="button" aria-pressed={filter === item} onClick={() => {
                        setFilter(item);
                        setSelectedSlug(collections.find((collection) => item === "전체" || collection.category === item)?.slug ?? "");
                    }}>{item}</button>
                ))}
            </div>
            {building ? (
                <div className="mouse-customization__featured">
                    <img src={assetPath + "/create-background.webp"} alt="여러 색상과 키캡으로 꾸민 키보드" width={1439} height={694} />
                    {editorPath && <Link className="btn btn--primary" to={editorPath}>커스터마이징</Link>}
                </div>
            ) : selected && preview && collectionPath ? (
                <>
                    <ul className="mouse-customization__collections" aria-label="키보드 콜라보레이션">
                        {visible.map((collection) => (
                            <li key={collection.slug}>
                                <button type="button" aria-pressed={selected.slug === collection.slug} onClick={() => setSelectedSlug(collection.slug)}>
                                    <img src={thumbnail(collection)} alt={collection.name} width={342} height={100} loading="lazy" />
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="mouse-customization__featured">
                        <img src={preview} alt={selected.name + " 컬렉션"} width={1439} height={694} />
                        <Link className="btn btn--primary" to={collectionPath}>콜라보레이션</Link>
                    </div>
                </>
            ) : <p className="keyboard-customization__empty" role="status">이 카테고리에 등록된 키보드 디자인이 없어요.</p>}
        </div>
    );
}
