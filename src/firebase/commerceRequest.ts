import { auth } from "../firebase/firebase";

// 주문 서버 오류: message 는 오류 코드, detail 은 서버가 알려준 원인 (상품명 · 남은 수량 등), status 는 HTTP 상태
export type CommerceErrorDetail = { title?: string; remaining?: number; requested?: number };
export class CommerceRequestError extends Error {
    readonly detail?: CommerceErrorDetail;
    readonly status?: number;

    constructor(code: string, detail?: CommerceErrorDetail, status?: number) {
        super(code);
        this.detail = detail;
        this.status = status;
    }
}

export async function commerceRequest<T>(action: string, payload: object = {}): Promise<T> {
    const user = auth.currentUser;
    if (!user) throw new Error("login-required");
    const token = await user.getIdToken().catch((error: { code?: string }) => {
        if (error.code === "auth/network-request-failed") throw new Error("commerce-network");
        if (error.code === "auth/user-token-expired" || error.code === "auth/invalid-user-token" ||
            error.code === "auth/user-disabled" || error.code === "auth/user-not-found") throw new Error("login-required");
        throw error;
    });
    const signal = AbortSignal.timeout(15000);
    const response = await fetch("/api/commerce", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, action }),
        signal,
    }).catch((error: unknown) => {
        if (signal.aborted) throw new Error("commerce-timeout");
        if (error instanceof TypeError) throw new Error("commerce-network");
        throw error;
    });
    const result = await response.json().catch(() => null);
    if (!result && signal.aborted) throw new Error("commerce-timeout");
    if (!response.ok) {
        if (typeof result?.error === "string") throw new CommerceRequestError(result.error, result.detail, response.status);
        if (response.status === 401) throw new CommerceRequestError("login-required", undefined, 401);
        if (response.status >= 500) throw new CommerceRequestError("commerce-unavailable", undefined, response.status);
        throw new CommerceRequestError("commerce-invalid-response", undefined, response.status);
    }
    if (!result) throw new Error("commerce-invalid-response");
    return result as T;
}
