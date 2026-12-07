import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { commerceRequest } from "../firebase/commerceRequest";
import { requestTransitions, type CommerceRequest, type RequestStatus } from "../data/commerceData";
import { productData } from "../data/productData";
import { useCommerceStore } from "../store/useCommerceStore";
import { PageHeading } from "./info/PageLayout";
import "../style/Operations.scss";

const inventoryOptions = [...new Map(productData.flatMap(({ sku, title }) => sku ? [[sku, title] as const] : [])).entries(),
    ["orochi-v2-top-shell", "Razer Orochi V2 Top Shell"]];

type RequestPage = { requests: CommerceRequest[]; next: string | null };

function RequestRow({ request, onUpdate }: { request: CommerceRequest; onUpdate: () => Promise<void> }) {
    const [note, setNote] = useState(request.operatorNote ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function update(status: RequestStatus) {
        setBusy(true);
        setError("");
        try {
            await commerceRequest("operator-update", { id: request.id, status, note });
            await onUpdate();
        } catch {
            setError("상태를 저장하지 못했어요. 최신 목록을 확인하고 다시 시도해 주세요.");
        } finally {
            setBusy(false);
        }
    }

    const transitions = requestTransitions(request.type, request.status);
    return <li className="design-panel operations__request">
        <h3>{request.type === "return" ? request.resolution === "exchange" ? "교환" : "반품" : "제품 지원"} · {request.status}</h3>
        <p>{request.product} {request.orderId && `· 주문번호 ${request.orderId}`}</p>
        <p>{request.reason}</p>
        {request.content && <p>{request.content}</p>}
        {request.address && <p>회수 주소 {request.address}</p>}
        {transitions.length > 0 && <>
            <label>고객 안내
                <textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <div className="operations__actions">
                {transitions.map((status) => <button key={status} type="button" className="btn btn--primary btn--sm"
                    disabled={busy} onClick={() => void update(status)}>{status}</button>)}
            </div>
        </>}
        {transitions.length === 0 && request.operatorNote && <p>{request.operatorNote}</p>}
        {error && <p role="alert">{error}</p>}
    </li>;
}

function InventoryEditor() {
    const [sku, setSku] = useState("");
    const [stock, setStock] = useState<{ sku: string; quantity: number | null }>();
    const [quantity, setQuantity] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const loaded = stock?.sku === sku.trim();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const isSave = loaded && (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "save";
        setBusy(true);
        setMessage("");
        try {
            const selectedSku = sku.trim();
            const result = await commerceRequest<{ quantity: number | null }>("inventory", {
                sku: selectedSku,
                ...(isSave ? { quantity: Number(quantity), expected: stock.quantity } : {}),
            });
            setStock({ sku: selectedSku, quantity: result.quantity });
            setQuantity(String(result.quantity ?? ""));
            setMessage(isSave ? "재고를 저장했어요." : result.quantity === null ? "등록된 재고가 없어요." : "현재 재고를 불러왔어요.");
        } catch (error) {
            if (error instanceof Error && error.message === "stock-changed") {
                setStock(undefined);
                setMessage("다른 주문이나 작업으로 재고가 바뀌었어요. 다시 조회해 주세요.");
            } else setMessage("재고를 처리하지 못했어요. SKU와 수량을 확인해 주세요.");
        } finally {
            setBusy(false);
        }
    }

    return <form className="design-panel operations__inventory" onSubmit={submit}>
        <h2>상품 재고</h2>
        <label>상품 SKU
            <input required list="operations-skus" value={sku} onChange={(event) => {
                setSku(event.target.value); setStock(undefined); setQuantity(""); setMessage("");
            }} />
        </label>
        <datalist id="operations-skus">
            {inventoryOptions.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </datalist>
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>재고 조회</button>
        {loaded && <>
            <label>판매 가능 수량
                <input required type="number" min={0} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </label>
            <button type="submit" value="save" className="btn btn--primary btn--sm" disabled={busy}>재고 저장</button>
        </>}
        {message && <p role="status">{message}</p>}
    </form>;
}

export function Operations() {
    const account = useCommerceStore((state) => state.account);
    if (!account?.operator) return <section className="design-page design-empty">
        <PageHeading title="운영 권한을 확인할 수 없어요" />
        <Link className="btn btn--primary btn--sm" to="/mypage">마이페이지로 돌아가기</Link>
    </section>;
    return <OperatorPanel />;
}

function OperatorPanel() {
    const [page, setPage] = useState<RequestPage | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const refresh = async () => {
        const result = await commerceRequest<RequestPage>("operator-list");
        setPage(result);
    };

    useEffect(() => {
        let active = true;
        commerceRequest<RequestPage>("operator-list").then((result) => {
            if (active) setPage(result);
        }).catch(() => {
            if (active) setError("요청 목록을 불러오지 못했어요.");
        });
        return () => { active = false; };
    }, []);

    async function loadMore() {
        if (!page?.next) return;
        setBusy(true);
        setError("");
        try {
            const next = await commerceRequest<RequestPage>("operator-list", { cursor: page.next });
            setPage({ requests: [...page.requests, ...next.requests], next: next.next });
        } catch {
            setError("다음 요청을 불러오지 못했어요.");
        } finally {
            setBusy(false);
        }
    }

    async function importRequests() {
        setBusy(true);
        setError("");
        try {
            let cursor: string | null = null;
            do {
                const result: { next: string | null } = await commerceRequest("import-legacy-requests", { cursor });
                cursor = result.next;
            } while (cursor);
            await refresh();
        } catch {
            setError("기존 요청을 가져오지 못했어요. 다시 시도해 주세요.");
        } finally {
            setBusy(false);
        }
    }

    return <div className="design-page design-container operations">
        <PageHeading title="쇼핑몰 운영" />
        <InventoryEditor />
        <section aria-labelledby="operations-requests">
            <h2 id="operations-requests">고객 요청</h2>
            <div className="operations__actions">
                <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => {
                    setError(""); void refresh().catch(() => setError("요청 목록을 불러오지 못했어요."));
                }}>새로고침</button>
                <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => void importRequests()}>기존 요청 가져오기</button>
            </div>
            {error && <p role="alert">{error}</p>}
            {!page && !error && <p role="status">요청을 불러오는 중이에요.</p>}
            {page?.requests.length === 0 && <p>접수된 요청이 없어요.</p>}
            <ul className="operations__requests">
                {page?.requests.map((request) => <RequestRow key={request.id} request={request} onUpdate={refresh} />)}
            </ul>
            {page?.next && <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => void loadMore()}>더 보기</button>}
        </section>
    </div>;
}
