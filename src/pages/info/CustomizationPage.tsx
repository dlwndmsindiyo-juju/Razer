import { Link, useSearchParams } from "react-router-dom";
import { Breadcrumb } from "../../components/common/Breadcrumb";
import { customConfigs } from "../../data/customData";
import { getProductById } from "../../data/productData";
import { MouseCustomization } from "./MouseCustomization";
import { KeyboardCustomization } from "./KeyboardCustomization";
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
    const keyboard = activeTab.key === "keyboard";
    const product = mouseId ? getProductById(mouseId) : undefined;

    return (
        <section className="design-page customization-page">
            <MouseCustomizationHero key={keyboard ? "keyboard" : "mouse"} keyboard={keyboard} />
            <Breadcrumb inline />
            <div className="customization-page__tabs" role="navigation" aria-label="커스터마이징 카테고리">
                {tabs.map(({ key, label }) => (
                    <Link key={key} to={`?category=${key}`} aria-current={activeTab.key === key ? "page" : undefined}>
                        <img src={`/images/customize/tab-${key}.svg`} alt="" />
                        <span>{label}</span>
                    </Link>
                ))}
            </div>
            {activeTab.key === "keyboard" ? <KeyboardCustomization />
                : product && <MouseCustomization product={product} productType={activeTab.key} />}
        </section>
    );
}
