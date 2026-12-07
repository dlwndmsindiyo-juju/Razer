import { auth } from "../firebase/firebase";

export async function commerceRequest<T>(action: string, payload: object = {}): Promise<T> {
    const user = auth.currentUser;
    if (!user) throw new Error("login-required");
    const token = await user.getIdToken();
    const response = await fetch("/api/commerce", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, action }),
        signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error ?? "commerce-unavailable");
    return result as T;
}
