import { Link, useSearchParams } from "react-router-dom";
import { Breadcrumb } from "../../components/common/Breadcrumb";
import { customConfigs, getCustomPath } from "../../data/customData";
import { heroCustomizeProductId } from "../../data/homeData";
import { getProductById } from "../../data/productData";
import { MouseCustomization } from "./MouseCustomization";
import { MouseCustomizationHero } from "./MouseCustomizationHero";

const tabs = [
    { key: "mouse", label: "마우스" },
    { key: "shell", label: "탑 쉘" },
    { key: "pad", label: "패드" },
    { key: "keyboard", label: "키보드" },
] as const;
const mouseId = customConfigs.find((config) => config.kind === "mouse")?.productIds[0];

export function CustomizationPage() {
    const [searchParams] = useSearchParams();
    const activeTab = tabs.find(({ key }) => key === searchParams.get("category")) ?? tabs[0];
    const productId = activeTab.key === "keyboard" ? heroCustomizeProductId : mouseId;
    const product = productId ? getProductById(productId) : undefined;

    return (
        <section className="design-page customization-page">
            <MouseCustomizationHero />
            <Breadcrumb inline />
            <nav className="customization-page__tabs" aria-label="커스터마이징 카테고리">
                {tabs.map(({ key, label }) => (
                    <Link key={key} to={`?category=${key}`} aria-current={activeTab.key === key ? "page" : undefined}>
                        <img src={`/images/customize/tab-${key}.svg`} alt="" />
                        <span>{label}</span>
                    </Link>
                ))}
            </nav>
            {activeTab.key !== "keyboard" && product ? <MouseCustomization product={product} productType={activeTab.key} /> : (
                <div className="design-container customization-page__body">
                    <h1 className="design-heading">{activeTab.label} 커스터마이징</h1>
                    {product && (
                        <div className="customization-page__product" key={product.id}>
                            <img src={product.image} alt="" />
                            <h2>{product.title}</h2>
                            <Link className="btn btn--primary" to={getCustomPath(product)}>커스터마이징 시작</Link>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
