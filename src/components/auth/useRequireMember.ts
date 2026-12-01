import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/useAuthStore";

export function useRequireMember() {
    const { pathname, search, hash } = useLocation();
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const authReady = useAuthStore((state) => state.authReady);

    return () => {
        if (user) return true;
        if (authReady) navigate("/login", { state: { from: pathname + search + hash } });
        return false;
    };
}
