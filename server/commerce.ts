import process from "node:process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import type { ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import type { Firestore } from "firebase-admin/firestore";
import { getProductById } from "../src/data/productData.js";
import { getCustomConfig } from "../src/data/customData.js";
import { getFreeShippingBenefit, gradeCouponDiscount, gradeForSpend, welcomeCoupon } from "../src/data/membershipData.js";
import type { MembershipRewards } from "../src/data/membershipData";
import { getShippingAmounts, subtotal } from "../src/data/checkoutData.js";
import { requestTransitions } from "../src/data/commerceData.js";
import type { CommerceRequest, PlaceOrder, RequestStatus } from "../src/data/commerceData";
import type { CartItem, Order } from "../src/types/product";

// detail: 화면에 정확한 원인을 보여주기 위한 정보 (어느 상품인지 · 남은 수량 등) · 비밀 정보는 넣지 않는다
type ErrorDetail = { title?: string; remaining?: number; requested?: number };

class CommerceError extends Error {
    readonly code: string;
    readonly status: number;
    readonly detail?: ErrorDetail;

    constructor(code: string, status = 400, detail?: ErrorDetail) {
        super(code);
        this.code = code;
        this.status = status;
        this.detail = detail;
    }
}

// 관리자 키: FIREBASE_SERVICE_ACCOUNT_JSON(키 내용) → FIREBASE_SERVICE_ACCOUNT_PATH(파일 경로) → server/serviceAccountKey.json 순서로 찾는다.
// 키가 없으면 예전에는 cert({})가 이름 없는 Error를 던져 원인이 숨겨졌으므로, 무엇이 빠졌는지 서버 로그에 남긴다.
function serviceAccount() {
    const inline = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    const path = resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() || "server/serviceAccountKey.json");
    const source = inline ? "FIREBASE_SERVICE_ACCOUNT_JSON" : existsSync(path) ? path : "";
    if (!source) {
        console.error(`Commerce not configured: FIREBASE_SERVICE_ACCOUNT_JSON 이 비어 있고 ${path} 파일도 없습니다.`);
        throw new CommerceError("commerce-not-configured", 503);
    }
    try {
        const key = JSON.parse(inline || readFileSync(path, "utf8")) as ServiceAccount & Record<string, unknown>;
        if (typeof key.project_id !== "string" || typeof key.client_email !== "string" || typeof key.private_key !== "string") throw new Error("missing fields");
        return key;
    } catch (error) {
        console.error(`Commerce not configured: ${source} 의 관리자 키를 읽을 수 없습니다 (${error instanceof Error ? error.message : "unknown"}).`);
        throw new CommerceError("commerce-not-configured", 503);
    }
}

export function services() {
    const name = "commerce";
    const projectId = process.env.GCLOUD_PROJECT;
    const emulator = process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST && projectId?.startsWith("demo-");
    const app = getApps().find((entry) => entry.name === name) ??
        initializeApp(emulator ? { projectId } : { credential: cert(serviceAccount()) }, name);
    return { auth: getAuth(app), db: getFirestore(app) };
}

const refs = (db: Firestore, uid: string) => {
    const account = db.collection("commerceAccounts").doc(uid);
    return { account, orders: account.collection("orders"), user: db.collection("users").doc(uid) };
};

const trim = (value: unknown, limit: number) => typeof value === "string" ? value.trim().slice(0, limit) : "";
const normalizeOrders = (value: unknown): Order[] => Array.isArray(value) ? value : [];
const balance = (spend: number): MembershipRewards => ({ grade: gradeForSpend(spend), spend, points: 0, coupons: [] });
const returnRequestId = (uid: string, orderId: unknown) => `${uid}-${orderId}`;

function award(membership: MembershipRewards, net: number): MembershipRewards {
    const spend = membership.spend + net;
    const grade = gradeForSpend(spend);
    const coupons = membership.coupons.slice();
    const reached = [ ...(spend > 0 ? ["silver"] as const : []), ...(spend >= 200000 ? ["gold"] as const : []), ...(spend >= 600000 ? ["vip"] as const : []) ];
    for (const tier of reached) {
        if (!coupons.some((coupon) => coupon.grade === tier)) coupons.push({ id: `${tier}-1`, grade: tier }, { id: `${tier}-2`, grade: tier });
    }
    return { grade, spend, points: membership.points + Math.floor(net / 100), coupons };
}

function initialMembership(orders: Order[]) {
    const eligible = orders.filter((order) => !order.test && order.status === "배송 완료")
        .map((order) => Math.max(0, subtotal(order.items) - (order.welcomeCouponDiscount ?? 0) - (order.gradeCouponDiscount ?? 0)));
    return {
        ...award(balance(0), eligible.reduce((sum, price) => sum + price, 0)),
        points: eligible.reduce((sum, price) => sum + Math.floor(price / 100), 0),
    };
}

function pricedLines(input: PlaceOrder["items"]) {
    if (!Array.isArray(input) || input.length === 0 || input.length > 30) throw new CommerceError("invalid-items");
    const ids = new Set<number>();
    const stock = new Map<string, number>();
    const titles = new Map<string, string>();
    const addStock = (key: string, count: number, title: string) => {
        stock.set(key, (stock.get(key) ?? 0) + count);
        titles.set(key, title);
    };
    const items = input.map((item): CartItem => {
        if (!item || !Number.isSafeInteger(item.id) || ids.has(item.id) || !Number.isInteger(item.count) || item.count < 1 || item.count > 99) {
            throw new CommerceError("invalid-items");
        }
        ids.add(item.id);
        const direct = getProductById(item.id);
        const link = trim(item.link, 400);
        const route = link.match(/^\/(?:products\/(mice|mousepads)\/(\d+)\/customize|info\/promotion\/custom\/editor\/(mice|mousepads)\/(\d+))(?:\?[^#]*)?$/);
        if (Boolean(direct) === Boolean(route)) throw new CommerceError("invalid-items");
        const origin = route ? getProductById(Number(route[2] ?? route[4])) : undefined;
        const config = origin && origin.category === (route?.[1] ?? route?.[3]) ? getCustomConfig(origin) : undefined;
        if (link && !config) throw new CommerceError("invalid-items");
        // 이전 커스텀 장바구니는 링크와 기존 옵션에서 재고 SKU를 복원한다.
        const legacyChoice = config?.kind === "mousepad"
            ? config.sizes.find((choice) => choice.price === item.price)
            : config?.kind === "mouse" ? config.colors.find((choice) => item.size?.includes(choice.label)) : undefined;
        const backing = config ? getProductById(item.inventoryProductId ?? legacyChoice?.productId ?? origin!.id) : direct;
        if (!backing || !backing.sku || (config && !config.productIds.includes(backing.id)) ||
            (!config && (backing.soldOut || backing.stockStatus === "outOfStock"))) {
            throw new CommerceError("out-of-stock", 409, { title: backing?.title ?? direct?.title ?? origin?.title, remaining: 0, requested: item.count });
        }
        const shell = config?.kind === "mouse" && (item.customShell ?? item.price === config.price + config.topShell.price);
        const price = config?.kind === "mouse" ? config.price + (shell ? config.topShell.price : 0)
            : config?.kind === "mousepad" ? config.sizes.find((choice) => choice.productId === backing.id)?.price : backing.price;
        if (price == null) throw new CommerceError("invalid-items");
        addStock(backing.sku, item.count, config ? `${config.title} 커스텀 (${backing.title})` : backing.title);
        if (shell) addStock("orochi-v2-top-shell", item.count, `${config?.title ?? "커스텀 마우스"} 상단 커버`);
        return {
            id: item.id, title: config ? `${config.title} 커스텀` : backing.title, price,
            category: backing.category, count: item.count, image: backing.image,
            size: config ? trim(item.size, 500) : backing.selectedOptions?.map(({ value }) => value).join(" · ") ?? "",
            ...(config ? { link, inventoryProductId: backing.id, customShell: shell } : {}),
        };
    });
    return { items, stock, titles };
}

export async function placeOrder(db: Firestore, uid: string, input: PlaceOrder) {
    const { id, coupon, expectedTotal, receiver } = input;
    // 사용할 적립금 (없으면 0 · 1원 단위)
    const pointsToUse = input.points ?? 0;
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(expectedTotal)) throw new CommerceError("invalid-order");
    if (!Number.isSafeInteger(pointsToUse) || pointsToUse < 0) throw new CommerceError("points-unavailable");
    const name = trim(receiver?.name, 80);
    const phone = trim(receiver?.phone, 30);
    const address = trim(receiver?.address, 400);
    if (!name || phone.replace(/\D/g, "").length < 10 || !address) throw new CommerceError("invalid-address");
    const { account, orders, user } = refs(db, uid);
    const orderRef = orders.doc(String(id));
    const now = new Date().toISOString();
    return db.runTransaction(async (tx) => {
        const [prior, accountDoc, userDoc] = await Promise.all([tx.get(orderRef), tx.get(account), tx.get(user)]);
        if (prior.exists) return prior.data() as Order;
        const cart = (userDoc.get("cartItems") ?? []) as CartItem[];
        const requested = input.fromCart && Array.isArray(input.items) ? input.items.map((line) => {
            const saved = cart.find((item) => item.id === line?.id);
            if (!saved || line.count > saved.count) throw new CommerceError("cart-changed", 409);
            return { ...saved, count: line.count };
        }) : input.items;
        const { items, stock, titles } = pricedLines(requested);
        const legacy = normalizeOrders(userDoc.get("orderList") ?? userDoc.get("OrderList"));
        const current = accountDoc.data() as { membership: MembershipRewards; orderCount: number; welcomeUsed?: boolean } | undefined;
        const member = current?.membership ?? initialMembership(legacy);
        const orderCount = (current?.orderCount ?? 0) + legacy.length;
        const welcomeIssued = userDoc.get("welcomeCouponIssuedAt");
        const shipping = getFreeShippingBenefit({ membershipGrade: member.grade, welcomeCouponIssuedAt: welcomeIssued }, orderCount);
        const merchandise = subtotal(items);
        const delivery = getShippingAmounts(merchandise, Boolean(shipping));
        let discount = 0;
        let gradeCouponDiscountAmount = 0;
        if (coupon === "welcome") {
            if (!welcomeIssued || current?.welcomeUsed || legacy.some((order) => order.welcomeCouponDiscount)) {
                throw new CommerceError("welcome-coupon-unavailable", 409);
            }
            discount = Math.min(merchandise, welcomeCoupon.amount);
        } else if (coupon) {
            const gradeCoupon = member.coupons.find((entry) => entry.id === coupon && !entry.usedAt);
            if (!gradeCoupon) throw new CommerceError("grade-coupon-unavailable", 409);
            discount = gradeCouponDiscountAmount = gradeCouponDiscount(merchandise, gradeCoupon.grade);
        }
        // 적립금: 보유한 만큼 · 결제 금액(상품 + 배송비 - 쿠폰)을 넘지 않게
        if (pointsToUse > member.points || pointsToUse > merchandise + delivery.charged - discount) {
            throw new CommerceError("points-unavailable", 409, { remaining: member.points, requested: pointsToUse });
        }
        const total = merchandise + delivery.charged - discount - pointsToUse;
        if (total !== expectedTotal) throw new CommerceError("price-changed", 409);
        const inventory = [...stock].map(([sku, count]) => ({ ref: db.collection("commerceInventory").doc(sku), count, title: titles.get(sku) ?? sku }));
        const quantities = await tx.getAll(...inventory.map(({ ref }) => ref));
        quantities.forEach((quantity, index) => {
            const remaining = quantity.get("quantity");
            const { count, title } = inventory[index];
            if (!Number.isSafeInteger(remaining)) throw new CommerceError("stock-not-configured", 409, { title });
            if (remaining < count) throw new CommerceError("out-of-stock", 409, { title, remaining: Math.max(0, remaining), requested: count });
        });
        // 실적 · 적립은 쿠폰 · 적립금을 뺀 실제 결제 상품 금액 기준
        const net = Math.max(0, merchandise - discount - pointsToUse);
        const membership = award({
            ...member,
            points: member.points - pointsToUse,
            coupons: member.coupons.map((entry) => entry.id === coupon ? { ...entry, usedAt: now } : entry),
        }, net);
        const order: Order = {
            id, items, price: total, test: true, date: now, status: "테스트 주문 완료",
            receiver: { name, phone, address, memo: trim(receiver.memo, 50) },
            ...(coupon === "welcome" && discount > 0 ? { welcomeCouponDiscount: discount } : {}),
            ...(shipping === "first-order" && delivery.discount > 0 ? { firstOrderShippingDiscount: delivery.discount } : {}),
            ...(gradeCouponDiscountAmount ? { gradeCouponId: coupon, gradeCouponDiscount: gradeCouponDiscountAmount } : {}),
            pointsEarned: Math.floor(net / 100),
            ...(pointsToUse > 0 ? { pointsUsed: pointsToUse } : {}),
        };
        if (input.fromCart) {
            const counts = new Map(items.map(({ id, count }) => [id, count]));
            tx.update(user, { cartItems: cart.flatMap((item) => {
                const remaining = item.count - (counts.get(item.id) ?? 0);
                return remaining > 0 ? [{ ...item, count: remaining }] : [];
            }) });
        }
        inventory.forEach(({ ref, count }) => tx.update(ref, { quantity: FieldValue.increment(-count) }));
        tx.create(orderRef, order);
        tx.set(account, { membership, orderCount: (current?.orderCount ?? 0) + 1, welcomeUsed: Boolean(current?.welcomeUsed || coupon === "welcome") }, { merge: true });
        return order;
    });
}

async function readAccount(db: Firestore, uid: string, operator: boolean) {
    const { account, orders, user } = refs(db, uid);
    const [member, history, old, requests] = await Promise.all([
        account.get(), orders.orderBy("date", "desc").get(), user.get(),
        db.collection("commerceRequests").where("uid", "==", uid).get(),
    ]);
    const legacy = normalizeOrders(old.get("orderList") ?? old.get("OrderList"));
    const merged = new Map(legacy.map((order) => [order.id, order]));
    for (const doc of history.docs) merged.set(Number(doc.id), doc.data() as Order);
    return {
        membership: member.get("membership") ?? initialMembership(legacy),
        orders: [...merged.values()],
        requests: requests.docs.map((entry) => {
            const request = entry.data() as CommerceRequest;
            const { type, reason, content, address, status, product, createdAt, updatedAt, operatorNote, orderId, resolution } = request;
            return { id: entry.id, type, reason, content, address, status, product, createdAt, updatedAt, operatorNote, orderId, resolution };
        }),
        operator,
    };
}

// 테스트 주문 구매 확정: 주문 2일 뒤 배송 중 → 그 2일 뒤(주문 4일 뒤)부터 배송 완료로 (src/types/mypageData.ts 와 같은 기준)
const DAY = 24 * 60 * 60 * 1000;
const TEST_CONFIRM_AFTER = 4 * DAY;

async function confirmOrder(db: Firestore, uid: string, rawId: unknown) {
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new CommerceError("invalid-request");
    const ref = refs(db, uid).orders.doc(String(id));
    return db.runTransaction(async (tx) => {
        const snapshot = await tx.get(ref);
        const order = snapshot.data() as Order | undefined;
        if (!order) throw new CommerceError("order-not-found", 404);
        if (order.status === "배송 완료") return order;
        const placed = Date.parse(order.date);
        const shipping = order.status === "테스트 주문 완료" || order.status === "배송 중";
        if (!order.test || !shipping || Number.isNaN(placed) || Date.now() - placed < TEST_CONFIRM_AFTER) {
            throw new CommerceError("confirm-not-available", 409);
        }
        const deliveredAt = new Date().toISOString();
        tx.update(ref, { status: "배송 완료", deliveredAt });
        return { ...order, status: "배송 완료", deliveredAt };
    });
}

async function createRequest(db: Firestore, uid: string, body: Record<string, unknown>) {
    const type = body.type;
    if (type !== "return" && type !== "support") throw new CommerceError("invalid-request");
    const reason = trim(body.reason, 200);
    const content = trim(body.content, 2000);
    const address = trim(body.address, 400);
    if (!reason || (type === "return" && (!address || !Number.isSafeInteger(body.orderId)))) throw new CommerceError("invalid-request");
    const { orders, user } = refs(db, uid);
    const now = new Date().toISOString();
    const ref = type === "return" ? db.collection("commerceRequests").doc(returnRequestId(uid, body.orderId)) : db.collection("commerceRequests").doc();
    return db.runTransaction(async (tx) => {
        const [existing, saved, legacy] = await Promise.all([
            tx.get(ref),
            type === "return" ? tx.get(orders.doc(String(body.orderId))) : Promise.resolve(undefined),
            type === "return" ? tx.get(user) : Promise.resolve(undefined),
        ]);
        if (existing.exists && existing.get("status") !== "거절") return { id: ref.id, ...existing.data() };
        const order = (saved?.data() as Order | undefined) ??
            normalizeOrders(legacy?.get("orderList") ?? legacy?.get("OrderList")).find((entry) => entry.id === body.orderId);
        if (type === "return" && (!order || (!order.test && order.status !== "배송 완료"))) throw new CommerceError("return-not-available", 409);
        const request: CommerceRequest = {
            id: ref.id, type, reason, content, address, status: "접수", createdAt: now, updatedAt: now,
            product: order?.items[0]?.title ?? trim(body.product, 200),
            ...(order ? { orderId: order.id, resolution: body.resolution === "exchange" ? "exchange" : "return" } : {}),
        };
        tx.set(ref, {
            ...request, uid, operatorNote: "",
            history: FieldValue.arrayUnion({ status: "접수", at: now }),
        }, { merge: true });
        return request;
    });
}

async function importLegacyRequests(db: Firestore, cursor: unknown) {
    const query = db.collection("users").orderBy("__name__").limit(25);
    const page = typeof cursor === "string" ? await query.startAfter(cursor).get() : await query.get();
    const collection = db.collection("commerceRequests");
    const writer = db.bulkWriter();
    let imported = 0;
    const pending = page.docs.flatMap((owner) => {
        const requests = owner.get("requests");
        if (!Array.isArray(requests)) return [];
        return requests.flatMap((entry) => {
            if (!entry || (entry.type !== "support" && entry.type !== "return")) return [];
            if (entry.type === "return" && !Number.isSafeInteger(entry.orderId)) return [];
            const requestId = trim(entry.id, 150);
            if (entry.type === "support" && (!requestId || requestId.includes("/"))) return [];
            const id = entry.type === "return" ? returnRequestId(owner.id, entry.orderId) : `legacy-${owner.id}-${requestId}`;
            const rawDate = trim(entry.createdAt, 10).replace(/\./g, "-");
            const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate + "T00:00:00.000Z" : new Date().toISOString();
            return [writer.create(collection.doc(id), {
                uid: owner.id, id, type: entry.type, status: "접수", product: trim(entry.product, 200),
                reason: trim(entry.reason, 200), address: trim(entry.address, 400), content: trim(entry.content, 2000),
                createdAt: date, updatedAt: date, ...(entry.type === "return" ? { orderId: entry.orderId } : {}),
            }).then(() => { imported += 1; }).catch((error: { code?: number }) => {
                if (error.code !== 6) throw error;
            })];
        });
    });
    await Promise.all([...pending, writer.close()]);
    return { imported, next: page.size === 25 ? page.docs.at(-1)?.id : null };
}

export async function commerce(request: Request) {
    const respond = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
    try {
        const bearer = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
        if (!bearer) return respond({ error: "login-required" }, 401);
        const { auth, db } = services();
        const member = await auth.verifyIdToken(bearer, true).catch(() => null);
        if (!member) return respond({ error: "login-required" }, 401);
        const operator = member.commerceOperator === true;
        const raw = await request.text();
        if (raw.length > 50000) return respond({ error: "request-too-large" }, 413);
        const body = JSON.parse(raw) as Record<string, unknown> | null;
        if (!body) return respond({ error: "invalid-request" }, 400);
        if (body.action === "account") return respond(await readAccount(db, member.uid, operator));
        if (body.action === "order") return respond(await placeOrder(db, member.uid, body as unknown as PlaceOrder));
        if (body.action === "request") return respond(await createRequest(db, member.uid, body));
        if (body.action === "confirm-order") return respond(await confirmOrder(db, member.uid, body.orderId));
        if (!operator) return respond({ error: "operator-required" }, 403);
        if (body.action === "import-legacy-requests") return respond(await importLegacyRequests(db, body.cursor));
        if (body.action === "operator-list") {
            const page = db.collection("commerceRequests").orderBy("updatedAt", "desc").orderBy("__name__").limit(51);
            const snapshot = typeof body.cursor === "string"
                ? await page.startAfter(...body.cursor.split("|", 2)).get() : await page.get();
            const entries = snapshot.docs.slice(0, 50);
            const last = entries.at(-1);
            return respond({ requests: entries.map((entry) => entry.data()), next: snapshot.size > 50 && last ? `${last.get("updatedAt")}|${last.id}` : null });
        }
        if (body.action === "operator-update") {
            const id = trim(body.id, 200);
            const next = body.status as RequestStatus;
            if (!id || id.includes("/")) throw new CommerceError("invalid-request");
            const ref = db.collection("commerceRequests").doc(id);
            await db.runTransaction(async (tx) => {
                const snapshot = await tx.get(ref);
                const saved = snapshot.data() as CommerceRequest | undefined;
                if (!saved || !requestTransitions(saved.type, saved.status).includes(next)) throw new CommerceError("invalid-transition", 409);
                const uid = snapshot.get("uid");
                if (next === "반품 완료" && saved.orderId && typeof uid === "string") {
                    const { account, orders } = refs(db, uid);
                    const orderRef = orders.doc(String(saved.orderId));
                    const [orderDoc, accountDoc] = await Promise.all([tx.get(orderRef), tx.get(account)]);
                    const order = orderDoc.data() as Order | undefined;
                    const membership = accountDoc.get("membership") as MembershipRewards | undefined;
                    if (order && membership && order.status !== "반품") {
                        const net = Math.max(0, subtotal(order.items) - (order.welcomeCouponDiscount ?? 0) - (order.gradeCouponDiscount ?? 0) - (order.pointsUsed ?? 0));
                        const spend = Math.max(0, membership.spend - net);
                        // 반품: 적립된 금액은 빼고 주문에 쓴 적립금은 돌려줌
                        tx.update(account, { membership: {
                            ...membership, spend, grade: gradeForSpend(spend),
                            points: Math.max(0, membership.points - (order.pointsEarned ?? 0)) + (order.pointsUsed ?? 0),
                        } });
                        tx.update(orderRef, { status: "반품" });
                    }
                }
                const at = new Date().toISOString();
                const note = trim(body.note, 500);
                tx.update(ref, {
                    status: next, updatedAt: at, operatorNote: note, operatorUid: member.uid,
                    history: FieldValue.arrayUnion({ status: next, at, note, operatorUid: member.uid }),
                });
            });
            return respond({ ok: true });
        }
        if (body.action === "inventory") {
            const sku = trim(body.sku, 100);
            const quantity = body.quantity;
            if (!/^[a-z0-9_.-]+$/i.test(sku) || sku === "." || sku === "..") throw new CommerceError("invalid-stock");
            const ref = db.collection("commerceInventory").doc(sku);
            if (quantity === undefined) return respond({ quantity: (await ref.get()).get("quantity") ?? null });
            if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0) throw new CommerceError("invalid-stock");
            await db.runTransaction(async (tx) => {
                const current = (await tx.get(ref)).get("quantity") ?? null;
                if (current !== body.expected) throw new CommerceError("stock-changed", 409);
                tx.set(ref, { quantity });
            });
            return respond({ quantity });
        }
        return respond({ error: "invalid-action" }, 400);
    } catch (error) {
        if (error instanceof CommerceError) return respond({ error: error.code, ...(error.detail ? { detail: error.detail } : {}) }, error.status);
        if (error instanceof SyntaxError) return respond({ error: "invalid-request" }, 400);
        // 이름만 남기면 원인을 알 수 없으므로 메시지 · 코드 · 위치까지 남긴다 (응답에는 여전히 내보내지 않음)
        console.error("Commerce request failed", error);
        return respond({ error: "commerce-unavailable" }, 503);
    }
}
