import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

// 휴대폰 번호: 숫자만 · 최대 11자리 · 자동 하이픈 (010-1234-5678)
const formatPhone = (value: string) => {
    const d = value.replace(/\D/g, "").slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
    return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
};

export function SupportInquiryForm({ onAccepted }: { onAccepted: () => void }) {
    const requestId = useRef<string>(null);
    const inFlight = useRef<AbortController>(null);
    const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
    const [phone, setPhone] = useState("");
    useEffect(() => () => inFlight.current?.abort(), []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (inFlight.current) return;
        const controller = new AbortController();
        inFlight.current = controller;
        const form = new FormData(event.currentTarget);
        const server = import.meta.env.VITE_SUPPORT_SERVER_URL ??
            window.location.origin;
        setStatus("sending");
        try {
            requestId.current ??= globalThis.crypto.randomUUID();
            const response = await fetch(new URL("/api/support/inquiries", server), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    requestId: requestId.current,
                    name: form.get("name"),
                    phone: form.get("phone"),
                    message: form.get("message"),
                    consent: form.has("consent"),
                }),
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
            });
            if (!response.ok || (await response.json()).accepted !== true) throw new Error();
            if (!controller.signal.aborted) onAccepted();
        } catch {
            if (!controller.signal.aborted) setStatus("error");
        } finally {
            inFlight.current = null;
        }
    }

    return <form className="shopping-assistant__form" onSubmit={submit}
        onChange={() => { requestId.current = null; }}>
        <fieldset disabled={status === "sending"}>
            <label>이름<input name="name" autoComplete="name" maxLength={60} required /></label>
            <label>휴대폰 번호<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national"
                value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} maxLength={13}
                pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}" title="010-1234-5678 형식으로 입력해 주세요" placeholder="010-1234-5678" required /></label>
            <label>문의 내용<textarea name="message" rows={3} maxLength={1000} required /></label>
            <label className="shopping-assistant__consent">
                <input name="consent" type="checkbox" required />
                <span>문의 처리와 안내를 위한 개인정보 수집에 동의합니다.</span>
            </label>
            <Link to={"/info/service/faq?topic=privacy"} target="_blank" rel="noopener noreferrer">개인정보 처리방침</Link>
            <button type="submit">{status === "sending" ? "접수 중…" : "문의 남기기"}</button>
        </fieldset>
        {status === "error" && <p className="shopping-assistant__form-error" role="alert">
            문의를 접수하지 못했어요. 잠시 후 다시 시도해 주세요.
        </p>}
    </form>;
}
