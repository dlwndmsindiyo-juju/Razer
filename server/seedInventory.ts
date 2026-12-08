import { productData } from "../src/data/productData.js";
import { services } from "./commerce.js";

// 주문 가능한 모든 상품 SKU (+ 커스텀 마우스 상단 커버)의 재고를 commerceInventory 에 등록한다.
// 이미 수량이 있는 SKU는 건드리지 않는다 (overwrite 를 켜면 모두 같은 수량으로 덮어씀).
export async function seedInventory(quantity: number, overwrite: boolean) {
    const { db } = services();
    const skus = [...new Set([...productData.flatMap((product) => product.sku ? [product.sku] : []), "orochi-v2-top-shell"])];
    let written = 0;
    let kept = 0;
    for (let start = 0; start < skus.length; start += 300) {
        const refs = skus.slice(start, start + 300).map((sku) => db.collection("commerceInventory").doc(sku));
        const snapshots = await db.getAll(...refs);
        const batch = db.batch();
        let count = 0;
        snapshots.forEach((snapshot, index) => {
            if (!overwrite && Number.isSafeInteger(snapshot.get("quantity"))) {
                kept += 1;
                return;
            }
            batch.set(refs[index], { quantity }, { merge: true });
            count += 1;
        });
        if (count) await batch.commit();
        written += count;
    }
    return { total: skus.length, written, kept };
}
