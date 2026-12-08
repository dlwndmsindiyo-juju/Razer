import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { footerGroups } from "../../data/footerData";
import { getCategoryPath, gnbMenus, productMenu, productMore, type GnbMenu } from "../../data/navData";
import { SearchOverlay } from "./SearchOverlay";
import { UserMenu } from "./UserMenu";
import { MobileMenu } from "./MobileMenu";
import { promoBarShortText, promoBarText } from "../../data/navData";
import { useCartStore } from "../../store/useCartStore";
import { useAuthStore } from "../../store/useAuthStore";
import { useLoginNotice } from "../../store/useLoginNotice";

export const Header = () => {
    const { pathname, key } = useLocation();
    const signedIn = useAuthStore((state) => Boolean(state.user));
    const cartCount = useCartStore((state) => state.items.reduce((total, item) => total + item.count, 0));
    const hasCartCount = signedIn && cartCount > 0;
    const showLoginNotice = useLoginNotice((state) => state.show);
    const [overlay, setOverlay] = useState<{ location: string; id: string }>();
    const openId = overlay?.location === key ? overlay.id : undefined;
    const openGroup = gnbMenus.find(({ slug }) => slug === openId);
    const isSearchOpen = openId === "search";
    // 닫히는 동안에도 내용이 보이도록 마지막으로 연 메뉴를 기억
    const [menuGroup, setMenuGroup] = useState<GnbMenu>();
    // 메뉴는 닫힌 상태로 먼저 그린 뒤 다음 프레임에 열어야 스르륵 내려옴
    // (처음 열 때 · 제품 → 프로모션처럼 열린 채로 탭을 바꿀 때 모두)
    const [menuOpen, setMenuOpen] = useState(false);
    const isMenuOpen = Boolean(openGroup) && menuOpen;
    const closeOverlay = () => setOverlay(undefined);
    const [promoVisible, setPromoVisible] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false); // 태블릿 · 모바일 햄버거 메뉴
    const closeMobile = useCallback(() => setMobileOpen(false), []);
    const toggleOverlay = (id: string) => {
        const group = gnbMenus.find(({ slug }) => slug === id);
        if (group) {
            setMenuGroup(group);
            setMenuOpen(false);
        }
        setOverlay(openId === id ? undefined : { location: key, id });
    };

    useEffect(() => {
        if (!openGroup || menuOpen) return;
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setMenuOpen(true));
        });
        return () => cancelAnimationFrame(frame);
    }, [openGroup, menuOpen]);

    useEffect(() => {
        if (!openId) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOverlay(undefined);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [openId]);

    return (
        <header className="header">
            {/* GNB */}
            <div className="header__gnb">
                <div className="header__inner">
                    {/* 태블릿 · 모바일: 햄버거 (왼쪽) */}
                    <button type="button" className="header__burger" aria-label="전체 메뉴 열기"
                        aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
                        <img src="/icons/ui/menu.svg" alt="" />
                    </button>
                    <h1 className="header__logo">
                        <Link to="/">
                            <img src="/icons/logo.svg" alt="Razer" />
                        </Link>
                    </h1>

                    <div role="navigation" className="header__nav">
                        {/* GNB 메뉴 = 푸터 그룹 타이틀 (footerData 공용) */}
                        <ul className="header__menu">
                            {footerGroups.map((group) => {
                                const expanded = openGroup?.slug === group.slug;
                                const isCurrent = pathname === `/info/${group.slug}`
                                    || pathname.startsWith(`/info/${group.slug}/`)
                                    || (group.slug === "product" && pathname.startsWith("/products/"));

                                return (
                                    <li key={group.slug}>
                                        <button type="button" className={isCurrent || expanded ? "is-active" : undefined}
                                            aria-expanded={expanded} aria-controls={expanded ? "gnb-submenu" : undefined}
                                            onClick={() => toggleOverlay(group.slug)}>
                                            {group.title}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <div className="header__utils">
                        <button
                            type="button"
                            className="header__icon"
                            aria-label="검색"
                            aria-expanded={isSearchOpen}
                            aria-controls="search-overlay"
                            onClick={() => toggleOverlay("search")}
                        >
                            <img src="/icons/search.svg" alt="" />
                        </button>
                        <Link to="/cart" className="header__icon header__icon--cart"
                            aria-label={hasCartCount ? `장바구니 ${cartCount}개` : "장바구니"}
                            onClick={(event) => {
                                // 로그인 전에는 장바구니로 가지 않고 안내만
                                if (signedIn) return;
                                event.preventDefault();
                                showLoginNotice("장바구니는 로그인 후 이용할 수 있어요.", "/cart");
                            }}>
                            <img src="/icons/cart.svg" alt="" />
                            {hasCartCount && <span className="header__cart-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
                        </Link>
                        <UserMenu />
                    </div>
                </div>
            </div>

            {/* 프로모션 바 (GNB 아래) · 좁은 화면에서는 글자가 옆으로 흘러감 */}
            {promoVisible && <div className="header__promo">
                <div className="header__promo-track">
                    <p className="header__promo-text">{promoBarText}</p>
                    <p className="header__promo-text header__promo-copy" aria-hidden="true">{promoBarText}</p>
                </div>
                <p className="header__promo-short">{promoBarShortText}</p>
                <button type="button" className="header__promo-close" aria-label="무료배송 안내 닫기"
                    onClick={() => setPromoVisible(false)}>
                    <img src="/icons/ui/close.svg" alt="" />
                </button>
            </div>}
            <MobileMenu open={mobileOpen} onClose={closeMobile} />

            {/* GNB 서브 메뉴 (열고 닫을 때 아래로 스르륵) */}
            {menuGroup && (
                <>
                    <div key={menuGroup.slug} id="gnb-submenu" className={"mega-menu" + (isMenuOpen ? " is-open" : "")}
                        inert={!openGroup} aria-hidden={!openGroup}>
                        <div className="mega-menu__clip">
                            <div className={`mega-menu__inner mega-menu__inner--${menuGroup.slug}`}>
                                <div className="mega-menu__head">
                                    <strong className="mega-menu__title">{menuGroup.title}</strong>
                                    <button type="button" className="mega-menu__close" aria-label="메뉴 닫기" onClick={closeOverlay}>
                                        <img src="/icons/ui/close.svg" alt="" />
                                    </button>
                                </div>

                                {menuGroup.slug === "product" ? (
                                    <div className="mega-menu__body">
                                        {/* 카테고리 카드: 이미지 · 이름 · → */}
                                        <div className="mega-menu__main">
                                            <strong className="mega-menu__col-title">{productMenu.title}</strong>
                                            <ul className="mega-menu__grid">
                                                {productMenu.categories.map((category) => (
                                                    <li key={category.slug}>
                                                        <Link to={getCategoryPath(category.slug)} state={{ breadcrumbRoot: menuGroup.slug }} className="mega-menu__tile" onClick={closeOverlay}>
                                                            <span className="mega-menu__thumb">
                                                                {category.image ? <img src={category.image} alt="" /> : <span className="mega-menu__no-image">{category.label}</span>}
                                                            </span>
                                                            <span className="mega-menu__label">
                                                                {category.label}
                                                                <img src="/icons/ui/arrow-right.svg" alt="" />
                                                            </span>
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        {/* RAZER 더 알아보기 */}
                                        <div className="mega-menu__more">
                                            <strong className="mega-menu__eyebrow">{productMore.title}</strong>
                                            <ul className="mega-menu__links">
                                                {productMore.links.map((link) => (
                                                    <li key={link.to}>
                                                        <Link to={link.to} state={{ breadcrumbRoot: menuGroup.slug }} onClick={closeOverlay}>
                                                            {link.label}
                                                            <img src="/icons/ui/chevron-right.svg" alt="" />
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                            <p className="mega-menu__note">{productMore.note}</p>
                                        </div>
                                    </div>
                                ) : (
                                    // 프로모션 · 서비스: 칼럼 2개 + 오른쪽 안내 박스
                                    <div className="mega-menu__body mega-menu__body--columns">
                                        {menuGroup.columns.map((column) => (
                                            <div key={column.title} className="mega-menu__col">
                                                <strong className="mega-menu__col-title">{column.title}</strong>
                                                <ul className="mega-menu__links mega-menu__links--tall">
                                                    {column.links.map((link) => (
                                                        <li key={link.to}>
                                                            <Link to={link.to} state={{ breadcrumbRoot: menuGroup.slug }} onClick={closeOverlay}>
                                                                {link.label}
                                                                <img src="/icons/ui/chevron-right.svg" alt="" />
                                                            </Link>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        ))}
                                        {menuGroup.box && (
                                            <div className="mega-menu__box">
                                                <strong>{menuGroup.box.pc.title}</strong>
                                                <p>{menuGroup.box.pc.text}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 뒤 배경 (누르면 닫기) */}
                    <div className={"mega-menu__dim" + (openGroup ? " is-open" : "")} onClick={closeOverlay} />
                </>
            )}

            {/* 검색창 */}
            {isSearchOpen && <SearchOverlay onClose={closeOverlay} />}
        </header>
    );
};
