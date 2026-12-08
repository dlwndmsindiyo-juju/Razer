import { useEffect } from "react";
import { Link } from "react-router-dom";
import { InlineToast } from "./InlineToast";
import { useLoginNotice } from "../../store/useLoginNotice";

// 로그인 안내 토스트 (기존 토스트 디자인 그대로 · 3초 뒤 사라짐 · 로그인하면 원래 화면으로 돌아옴)
export const LoginNotice = () => {
    const notice = useLoginNotice((state) => state.notice);
    const hide = useLoginNotice((state) => state.hide);

    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(hide, 3000);
        return () => window.clearTimeout(timer);
    }, [notice, hide]);

    if (!notice) return null;
    return <InlineToast floating tone="info" text={notice.text} onClose={hide}
        action={<Link to="/login" state={{ from: notice.from }} onClick={hide}>로그인하기</Link>} />;
};
