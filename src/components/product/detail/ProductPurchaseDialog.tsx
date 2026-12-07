import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { hiddenOptionLabels, optionLabelNames, optionValueNames } from "../../../data/detailData";
import { money } from "../../../data/checkoutData";
import { findVariant } from "../../../data/productData";
import type { Product } from "../../../types/product";
import { getVisibleProductOptions } from "./productOptionsData";

export function ProductPurchaseDialog({ product, quantity, onClose, onPurchase }: {
    product: Product;
    quantity: number;
    onClose: () => void;
    onPurchase: (variant: Product, count: number) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [selected, setSelected] = useState(product);
    const [hasPickedOption, setHasPickedOption] = useState(false);
    const [count, setCount] = useState(quantity);
    const groups = getVisibleProductOptions(product);
    const showSelection = groups.length === 0 || hasPickedOption;
    const options = selected.selectedOptions?.filter(({ label }) => !hiddenOptionLabels.includes(label)) ?? [];
    const available = selected.price != null && !selected.soldOut && selected.stockStatus !== "outOfStock";
    const total = selected.price == null ? "가격 미정" : money(selected.price * count);

    useEffect(() => {
        const panel = dialog.current;
        panel?.showModal();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            panel?.close();
            document.body.style.overflow = overflow;
        };
    }, []);

    return createPortal(<dialog ref={dialog} className="pd-purchase-dialog" aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); onClose(); }}
        onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <div className="pd-purchase-dialog__panel">
            <header className="pd-purchase-dialog__head">
                <h2 id={titleId} className="design-visually-hidden">구매 옵션 선택</h2>
                <button type="button" aria-label="구매 옵션 닫기" onClick={onClose} />
            </header>
            {groups.map(({ label, values }) => <details key={label} name={titleId} className="pd-purchase-dialog__group">
                <summary>{optionLabelNames[label] ?? label}</summary>
                <ul>
                    {values.map((value) => {
                        const active = options.some((option) => option.label === label && option.value === value);
                        const variant = active ? selected : findVariant(selected, label, value, label === "키보드 레이아웃");
                        const unavailable = !variant || variant.soldOut || variant.stockStatus === "outOfStock" || variant.price == null;
                        return <li key={value}>
                            <button type="button" aria-pressed={active} disabled={unavailable} onClick={(event) => {
                                if (!variant) return;
                                const group = event.currentTarget.closest("details");
                                if (group) {
                                    group.open = false;
                                    group.querySelector("summary")?.focus();
                                }
                                setSelected(variant);
                                setHasPickedOption(true);
                            }}><span>{optionValueNames[value] ?? value}</span>{unavailable && <span>품절</span>}</button>
                        </li>;
                    })}
                </ul>
            </details>)}
            {showSelection && <div className="pd-purchase-dialog__selection">
                <strong>{selected.title}</strong>
                {options.length > 0 && <span>{options.map(({ value }) => optionValueNames[value] ?? value).join(" · ")}</span>}
                <div className="pd-purchase-dialog__amount">
                    <div className="pd-purchase-dialog__quantity">
                        <button type="button" aria-label="수량 줄이기" disabled={count <= 1} onClick={() => setCount(count - 1)}>−</button>
                        <span>{count}</span>
                        <button type="button" aria-label="수량 늘리기" disabled={count >= 99} onClick={() => setCount(count + 1)}>+</button>
                    </div>
                    <strong aria-live="polite">{total}</strong>
                </div>
            </div>}
            <div className="pd-purchase-dialog__amount"><span>총 주문 금액</span><strong aria-live="polite">{showSelection ? total : "—"}</strong></div>
            <button type="button" className="pd-purchase-dialog__submit" disabled={!showSelection || !available}
                onClick={() => onPurchase(selected, count)}>구매하기</button>
        </div>
    </dialog>, document.body);
}
