import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { saveSupportInquiry } from "../../server/supportInquiry.js";

const appName = "support-inquiries";

function firestore() {
    const app = getApps().find(({ name }) => name === appName) ??
        initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, appName);
    return getFirestore(app);
}

const reply = (status) => Response.json(
    { accepted: status < 300 },
    { status, headers: { "Cache-Control": "no-store" } },
);

export async function POST(request) {
    if (request.headers.get("origin") !== new URL(request.url).origin) return reply(403);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
    const body = await request.text();
    if (Buffer.byteLength(body) > 12 * 1024) return reply(413);
    let inquiry;
    try {
        inquiry = JSON.parse(body);
    } catch {
        return reply(400);
    }
    return reply(await saveSupportInquiry(inquiry, firestore, FieldValue.serverTimestamp));
}
