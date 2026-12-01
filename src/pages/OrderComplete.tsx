import { Link, useLocation } from "react-router-dom";
import { orderCompleteImages } from "../data/pageImages";
import { getProductsByCollection } from "../data/productData";
import { PageHeading, ProductRail } from "./info/PageLayout";

const recommendations = getProductsByCollection("new").slice(0, 8);

export function OrderComplete() {
    const { state } = useLocation();
    const orderNumber = typeof state?.previewNumber === "string" ? state.previewNumber : undefined;
    return <div className="design-page design-container design-order-confirmation">
        <section className="design-order-complete">
            {orderNumber && <img src={orderCompleteImages.mascot} alt="" width={260} height={260} />}
            <PageHeading title={orderNumber ? "주문이 완료되었습니다" : "주문 정보를 확인할 수 없습니다"} />
            {orderNumber ? <>
                <p>주문하신 상품의 주문 번호는 <strong>{orderNumber}</strong>입니다.</p>
                <small>테스트 주문이며 실제 결제는 진행되지 않았습니다.</small>
                <Link to={typeof state?.orderId === "number" ? `/mypage?tab=orders&order=${state.orderId}` : "/mypage?tab=orders"}>주문 내역 보기</Link>
            </> : <Link className="btn btn--primary" to="/cart">장바구니로 돌아가기</Link>}
        </section>
        <section className="design-stack design-order-confirmation__recommendations">
            <h2>추천 상품</h2><ProductRail products={recommendations} title="추천 상품" />
        </section>
    </div>;
}
