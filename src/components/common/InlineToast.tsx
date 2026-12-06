import type { ReactNode } from "react";

export const InlineToast = ({ text, onClose, tone = "success", floating = false, action }: {
    text: string;
    onClose: () => void;
    tone?: "success" | "info";
    floating?: boolean;
    action?: ReactNode;
}) => {
    if (!text) return null;
    return (
        <div className={`inline-toast inline-toast--${tone}${floating ? " inline-toast--floating" : ""}`}>
            <span className="inline-toast__icon" aria-hidden="true" />
            <div className="inline-toast__content">
                <span className="inline-toast__text" role="status" title={text}>{text}</span>
                {action && <span className="inline-toast__action">{action}</span>}
            </div>
            <button type="button" className="inline-toast__close" onClick={onClose} aria-label="안내 닫기">
                <img src="/icons/ui/close.svg" alt="" />
            </button>
        </div>
    );
};
