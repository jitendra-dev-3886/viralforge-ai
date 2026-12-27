import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import { getBrands, createBrand, updateBrand, deleteBrand } from "../api/brand";

const BrandContext = createContext();

export function BrandProvider({ children }) {
    const { isAuthenticated } = useContext(AuthContext);
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedBrand, setSelectedBrand] = useState(null);

    const loadBrands = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getBrands();
            setBrands(response.brands || []);
        } catch (error) {
            console.error("Load Brands Error:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const addBrand = useCallback(async (payload) => {
        const response = await createBrand(payload);
        await loadBrands();
        return response;
    }, [loadBrands]);

    const editBrand = useCallback(async (brandId, payload) => {
        const response = await updateBrand(brandId, payload);
        await loadBrands();
        return response;
    }, [loadBrands]);

    const removeBrand = useCallback(async (brandId) => {
        const response = await deleteBrand(brandId);
        await loadBrands();
        return response;
    }, [loadBrands]);

    // Load brands only when authenticated
    useEffect(() => {
        if (!isAuthenticated) {
            setBrands([]);
            return;
        }
        loadBrands();
    }, [isAuthenticated, loadBrands]);

    const value = useMemo(() => ({
        brands,
        loading,
        selectedBrand,
        setSelectedBrand,
        loadBrands,
        addBrand,
        editBrand,
        removeBrand,
    }), [brands, loading, selectedBrand, loadBrands, addBrand, editBrand, removeBrand]);

    return (
        <BrandContext.Provider value={value}>
            {children}
        </BrandContext.Provider>
    );
}

export function useBrand() {
    return useContext(BrandContext);
}