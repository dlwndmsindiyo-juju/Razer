import { Link, useParams } from "react-router-dom";
import { getProductById } from "../../data/productData";
import { getCatalogScope } from "../../data/searchData";

const evangelionKeyboardImage = getProductById(1002)?.image;

const categories = ["collab", "mice", "keyboards", "mousepads", "audio", "controllers", "content-creation", "goods"].flatMap((slug) => {
    const scope = getCatalogScope(slug);
    const defaultImage = scope?.products.find((product) => product.image)?.image;
    const image = slug === "collab" ? evangelionKeyboardImage ?? defaultImage : defaultImage;
    return scope?.products.length ? [{ slug, title: scope.title, image }] : [];
});

export function ProductCategoryLinks({ allSelected = false }: { allSelected?: boolean }) {
    const { catalogSlug } = useParams();

    return <ul className="product-explore__categories" aria-label="제품 카테고리">
        <li>
            <Link to="/search" aria-current={allSelected ? "page" : undefined}>
                <span className="product-explore__image" aria-hidden="true">ALL</span>
                <span>전체</span>
            </Link>
        </li>
        {categories.map(({ slug, title, image }) => <li key={slug}>
            <Link to={`/products/${slug}`} state={{ breadcrumbRoot: "product" }} aria-current={catalogSlug === slug ? "page" : undefined}>
                <span className="product-explore__image">{image && <img src={image} alt="" />}</span>
                <span>{title}</span>
            </Link>
        </li>)}
    </ul>;
}
