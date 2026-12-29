import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getNiches } from "../api/niche";

const NicheContext = createContext(null);

export function NicheProvider({ children }) {
    const [niches, setNiches] = useState([]);
    const [loading, setLoading] = useState(false);
    const loadNiches = useCallback(async (includeInactive = false) => {
        setLoading(true);
        try {
            const response = await getNiches(includeInactive);
            setNiches(response.niches || []);
            return response.niches || [];
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        if (localStorage.getItem("token")) {
            loadNiches().catch(() => {});
        }
    }, [loadNiches]);
    const value = useMemo(() => ({ niches, loading, loadNiches }), [niches, loading, loadNiches]);
    return <NicheContext.Provider value={value}>{children}</NicheContext.Provider>;
}

export const useNiches = () => useContext(NicheContext);
