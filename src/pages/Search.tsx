import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { productData } from "../data/productData";
import type { Product } from "../types/product";
import {
    applyFilters,
    getCatalogScope,
    getFilterGroups,
    recommendedIds,
    sortOptions,
    sortProducts,
    toCardProduct,
    type SelectedFilters,
} from "../data/searchData";
import { HomeProductList } from "../components/home/HomeProductList";
import { ProductCategoryLinks } from "../components/product/ProductCategoryLinks";
import { FilterPanel } from "../components/search/FilterPanel";
import { SortDropdown } from "../components/search/SortDropdown";
import { Breadcrumb } from "../components/common/Breadcrumb";

// 검색 결과 페이지 (헤더 검색창에서 엔터 → /search?q=검색어)
const PAGE_SIZE = 24;

export const CatalogPage = () => {
    const { catalogSlug } = useParams();
    const scope = catalogSlug ? getCatalogScope(catalogSlug) : undefined;
    if (!scope) return <section className="home-section search-page"><h1>상품 목록을 찾을 수 없어요.</h1><Link to="/search">전체 상품 보기</Link></section>;
    return <Search key={catalogSlug} title={scope.title} products={scope.products} />;
};

export const Search = ({ title, products = productData, catalogOverview = false }: {
    title?: string;
    products?: Product[];
    catalogOverview?: boolean;
}) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const keyword = searchParams.get("q") ?? "";
    const pageTitle = title ?? (keyword ? null : "전체");
    const changeKeyword = (value: string) => {
        const next = new URLSearchParams(searchParams);
        if (value) next.set("q", value);
        else next.delete("q");
        next.delete("page");
        setSearchParams(next, { replace: true });
    };

    // 입력칸은 따로 들고 있음: 한글 조합 중(ㅁ → 마 → 망)에 주소를 바꾸면 입력칸이 다시 그려져서
    // 조합이 끊기고 "ㅁ마망우웃스" 처럼 글자가 쌓임 → 조합이 끝났을 때만 검색어(주소)에 반영
    const [text, setText] = useState(keyword);
    const composing = useRef(false);
    useEffect(() => {
        if (!composing.current) setText(keyword); // 헤더 검색 등 밖에서 검색어가 바뀌면 입력칸도 맞춤
    }, [keyword]);
    const sortId = sortOptions.find(({ id }) => id === searchParams.get("sort"))?.id ?? "recommended";
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const requestedPage = Number(searchParams.get("page"));
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const resultsRef = useRef<HTMLElement>(null);

    const searched = useMemo(() => {
        const word = keyword.trim().toLowerCase();
        return word ? products.filter((product) =>
            [product.title, product.sku, product.summary].some((text) => text?.toLowerCase().includes(word)),
        ) : products;
    }, [keyword, products]);
    const groups = useMemo(() => getFilterGroups(searched), [searched]);
    const selected = useMemo<SelectedFilters>(() => Object.fromEntries(groups.map(({ id, options }) => [
        id, options.filter((option) => searchParams.getAll("filter." + id).includes(option.id)).map((option) => option.id),
    ])), [groups, searchParams]);

    // 검색어 → 필터 → 정렬 순서로 적용
    const results = useMemo(() => sortProducts(applyFilters(searched, selected, groups), sortId),
        [searched, selected, groups, sortId]);

    const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const visibleProducts = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    // 번호는 5개씩 (지금 페이지가 가운데 · 처음 · 끝에서는 붙여서)
    const firstNumber = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
    const pageNumbers = Array.from({ length: Math.min(5, pageCount) }, (_, i) => firstNumber + i);
    // 페이지를 바꾸면 목록 맨 위로
    const goPage = (number: number) => {
        const next = new URLSearchParams(searchParams);
        next.set("page", String(number));
        setSearchParams(next);
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const recommended = useMemo(
        () =>
            recommendedIds
                .map((id) => productData.find((p) => p.id === id))
                .filter((p): p is Product => p !== undefined)
                .map(toCardProduct),
        [],
    );

    const updateOptions = (update: (next: URLSearchParams) => void) => {
        const next = new URLSearchParams(searchParams);
        update(next);
        next.delete("page");
        setSearchParams(next, { replace: true });
    };

    const toggleFilter = (groupId: string, optionId: string) => {
        updateOptions((next) => {
            const key = "filter." + groupId;
            const ids = selected[groupId] ?? [];
            next.delete(key);
            const values = ids.includes(optionId) ? ids.filter((id) => id !== optionId) : [...ids, optionId];
            for (const id of values) next.append(key, id);
        });
    };

    const filterButton = useRef<HTMLButtonElement>(null);
    const closeFilter = useCallback(() => {
        setIsFilterOpen(false);
        filterButton.current?.focus();
    }, [setIsFilterOpen]);
    const selectedCount = Object.values(selected).reduce((sum, ids) => sum + ids.length, 0);

    return (
        <div className="search-page">
            {pageTitle && <h1 className="search-page__title">{pageTitle}</h1>}
            {/* 검색창 */}
            <form className="search-page__bar" role="search" onSubmit={(e) => e.preventDefault()}>
                <input
                    type="search"
                    className="search-page__input"
                    placeholder="무엇을 찾으시나요?"
                    aria-label="검색어"
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value);
                        if (!composing.current) changeKeyword(e.target.value);
                    }}
                    onCompositionStart={() => { composing.current = true; }}
                    onCompositionEnd={(e) => {
                        composing.current = false;
                        changeKeyword(e.currentTarget.value);
                    }}
                />
                <button type="submit" className="search-page__submit" aria-label="검색">
                    <img src="/icons/search.svg" alt="" />
                </button>
            </form>

            {/* 경로 표시: 검색창 아래 */}
            <Breadcrumb inline />

            {/* 검색 결과 */}
            <section className="home-section search-page__results" ref={resultsRef}>
                {(title || !keyword) && <ProductCategoryLinks allSelected={catalogOverview || !title} />}
                <div className="search-page__toolbar">
                    <button ref={filterButton} type="button" className="search-page__filter-btn" aria-haspopup="dialog" aria-expanded={isFilterOpen} onClick={() => setIsFilterOpen(true)}>
                        <img src="/icons/filter.svg" alt="" />
                        모든 필터{selectedCount > 0 && ` (${selectedCount})`}
                    </button>
                    <SortDropdown value={sortId} options={sortOptions} buttonLabel={sortId === "recommended" ? "정렬" : undefined}
                        onChange={(value) => updateOptions((next) => next.set("sort", value))} />
                    <span className="search-page__count" aria-live="polite">{results.length}개 상품</span>
                </div>

                {results.length > 0 ? (
                    <HomeProductList products={visibleProducts.map(toCardProduct)} />
                ) : (
                    <p className="home-section__empty">조건에 맞는 상품이 없어요.</p>
                )}
            </section>

            {/* 페이지 번호 (‹ 1 2 3 ›) */}
            {pageCount > 1 && (
                <div className="search-page__pages" role="group" aria-label="상품 목록 페이지">
                    <button type="button" className="search-page__page-arrow" aria-label="이전 페이지"
                        disabled={currentPage === 1} onClick={() => goPage(currentPage - 1)}>
                        <img src="/icons/ui/chevron-left.svg" alt="" />
                    </button>
                    {pageNumbers.map((number) => (
                        <button type="button" key={number} aria-label={`${number}페이지`}
                            aria-current={number === currentPage ? "page" : undefined} onClick={() => goPage(number)}>
                            {number}
                        </button>
                    ))}
                    <button type="button" className="search-page__page-arrow" aria-label="다음 페이지"
                        disabled={currentPage === pageCount} onClick={() => goPage(currentPage + 1)}>
                        <img src="/icons/ui/chevron-right.svg" alt="" />
                    </button>
                </div>
            )}

            {/* 추천상품 */}
            {!title && keyword && <section className="home-section search-page__recommend">
                <div className="home-section__header">
                    <h2 className="home-section__title">추천상품</h2>
                </div>
                <HomeProductList products={recommended} />
            </section>}

            <FilterPanel isOpen={isFilterOpen} groups={groups} selected={selected} onToggle={toggleFilter} onClose={closeFilter} onClear={() => updateOptions((next) => {
                for (const key of [...next.keys()]) if (key.startsWith("filter.")) next.delete(key);
            })} />
        </div>
    );
};


