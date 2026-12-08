import { auth } from "../firebase/firebase";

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
        if (typeof result?.error === "string") throw new Error(result.error);
        if (response.status === 401) throw new Error("login-required");
        if (response.status >= 500) throw new Error("commerce-unavailable");
        throw new Error("commerce-invalid-response");
    }
    if (!result) throw new Error("commerce-invalid-response");
    return result as T;
}
