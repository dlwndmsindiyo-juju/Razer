import { lazy, Suspense, useEffect } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { couponBoxPath } from "./data/membershipData";
import { InlineToast } from "./components/common/InlineToast";
import { LoginNotice } from "./components/common/LoginNotice";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { TopButton } from "./components/common/TopButton";
import { ShoppingAssistant } from "./components/support/ShoppingAssistant";
import { useDragScroll } from "./types/useDragScroll";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { MyPage } from "./pages/MyPage";
import { DiscordCallback } from "./pages/DiscordCallback";
import { CatalogPage, Search } from "./pages/Search";
import { Cart } from "./pages/Cart";
import { Payment } from "./pages/Payment";
import { Operations } from "./pages/Operations";

import { useAuthStore } from "./store/useAuthStore";
import "./App.scss";
import { ProductsDetail } from "./pages/products/ProductsDetail";
import { CollabPage } from "./pages/CollabPage";
import { PromotionPage } from "./pages/PromotionPage";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { FindId, PasswordReset } from "./pages/PasswordReset";
import { OrderComplete } from "./pages/OrderComplete";
import { AboutPage, EsportsPage } from "./pages/info/BrandPages";
import { NikoPage } from "./pages/info/NikoPage";
import { EsportsGreenPage } from "./pages/info/EsportsGreenPage";
import { FaqPage, SupportPage, WarrantyPage } from "./pages/info/ServicePages";
import { CareersPage, RazerCarePage, SustainabilityPage, ZVenturesPage } from "./pages/info/CompanyPages";
import { CareerOpeningsPage } from "./pages/info/CareerOpeningsPage";
import { careerOpeningsPath } from "./data/companyData";
import { BuyingGuidePage, ExclusivesPage, MembershipPage, ProductExplorePage } from "./pages/info/StorePages";
import { TechnologyPage } from "./pages/info/TechnologyPage";
import { CustomizationPage } from "./pages/info/CustomizationPage";
import { Breadcrumb } from "./components/common/Breadcrumb";

const ProductCustomize = lazy(() => import("./pages/products/ProductCustomize")
  .then(({ ProductCustomize }) => ({ default: ProductCustomize })));
const customizationEditor = (
  <Suspense fallback={<p role="status">커스텀 페이지를 불러오는 중이에요.</p>}>
    <ProductCustomize />
  </Suspense>
);

function MemberCheckout() {
  const user = useAuthStore((state) => state.user);
  const authReady = useAuthStore((state) => state.authReady);
  const { pathname, search, hash } = useLocation();

  if (!authReady) return <p role="status">로그인 상태를 확인하고 있어요.</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname + search + hash }} />;
}

function App() {
  useDragScroll(); // 가로 목록 마우스 드래그
  const initAuth = useAuthStore((state) => state.initAuth);
  const showCouponNotice = useAuthStore((state) => Boolean(state.user && state.user.uid === state.welcomeCouponNoticeUid));
  const dismissCouponNotice = useAuthStore((state) => state.dismissWelcomeCouponNotice);

  useEffect(() => {
    // 첫 방문과 새로고침 시 Firebase 로그인 상태 확인
    // initAuth가 반환하는 구독 해제 함수를 React에 전달
    return initAuth();
  }, [initAuth]);

  return (
    <>
      {/* 페이지 이동 시 맨 위로 */}
      <ScrollToTop />
      <Header />

      {/* 주소에 따라 메인 영역의 페이지만 변경 */}
      <main>
        {/* 경로 표시 (히어로가 있는 페이지는 페이지 안 히어로 아래) */}
        <Breadcrumb />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/password-reset" element={<PasswordReset />} />
          <Route path="/find-id" element={<FindId />} />
          {/* 디스코드 로그인 서버에서 돌아오는 주소 */}
          <Route path="/login/discord" element={<DiscordCallback />} />
          <Route path="/mypage" element={<MyPage />} />
          <Route path="/search" element={<Search />} />
          <Route path="/products/:catalogSlug" element={<CatalogPage />} />
          <Route element={<MemberCheckout />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Payment />} />
            <Route path="/operations" element={<Operations />} />
            <Route path="/checkout/complete" element={<OrderComplete />} />
          </Route>
          <Route
            path="/products/:category/:productId"
            element={<ProductsDetail />}
          />
          <Route
            path="/products/:category/:productId/customize"
            element={customizationEditor}
          />
          {/* 푸터 내부 링크 페이지 */}
          {/* 프로모션 알아보기 (PDF 화면) · 콜라보 상세 (콜라보 카드에서 이동) */}
          <Route path="/info/promotion/promotions" element={<PromotionPage />} />
          <Route path="/info/promotion/custom" element={<CustomizationPage />} />
          <Route path="/info/promotion/custom/editor/:category/:productId" element={customizationEditor} />
          <Route path="/info/product/how-to-buy" element={<BuyingGuidePage />} />
          <Route path="/info/product/explore" element={<ProductExplorePage />} />
          <Route path="/info/product/razer-exclusives" element={<ExclusivesPage />} />
          <Route path="/info/product/membership" element={<Navigate to="/info/service/membership" replace />} />
          <Route path="/info/service/membership" element={<MembershipPage />} />
          <Route path="/info/promotion/technology/:technology?" element={<TechnologyPage />} />
          <Route path="/info/promotion/esports" element={<EsportsPage />} />
          <Route path="/info/promotion/esports/niko" element={<NikoPage />} />
          <Route path="/info/promotion/esports/green" element={<EsportsGreenPage />} />
          <Route path="/info/service/faq" element={<FaqPage />} />
          <Route path="/info/service/registration-warranty" element={<WarrantyPage />} />
          <Route path="/info/service/support" element={<SupportPage />} />
          <Route path="/info/company/about" element={<AboutPage />} />
          <Route path="/info/company/sustainability" element={<SustainabilityPage />} />
          <Route path="/info/company/careers" element={<CareersPage />} />
          <Route path={careerOpeningsPath} element={<CareerOpeningsPage />} />
          <Route path="/info/company/zventures" element={<ZVenturesPage />} />
          <Route path="/info/service/razercare" element={<RazerCarePage />} />
          <Route path="/promotion/collab/:collabSlug" element={<CollabPage />} />
          <Route path="*" element={
            <section className="design-page not-found" aria-labelledby="not-found-title">
              <h1 id="not-found-title">페이지를 찾을 수 없어요.</h1>
              <p>주소를 확인하거나 홈으로 돌아가 주세요.</p>
              <Link className="btn btn--primary btn--sm" to="/">홈으로 돌아가기</Link>
            </section>
          } />
        </Routes>
      </main>

      <Footer />
      <LoginNotice />
      {showCouponNotice && <InlineToast floating
        text="적립금 쿠폰이 발급되었습니다. 쿠폰함을 확인해주세요."
        onClose={dismissCouponNotice}
        action={<Link to={couponBoxPath} onClick={dismissCouponNotice}>쿠폰함 바로가기</Link>}
      />}
      <div className="floating-actions">
        <ShoppingAssistant />
        <TopButton />
      </div>
    </>
  );
}

export default App;
