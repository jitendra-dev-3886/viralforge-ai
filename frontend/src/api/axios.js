import axios from "axios";

const resolveApiOrigin = () => {
    const envOrigin = import.meta.env.VITE_API_BASE_URL?.trim();
    if (envOrigin) {
        return envOrigin.replace(/\/$/, "");
    }
    if (typeof window !== "undefined") {
        const host = window.location.hostname;
        if (host === "localhost" || host === "127.0.0.1") {
            return "http://localhost:8000";
        }
    }
    return "https://api.viralflow.click";
};

export const apiOrigin = resolveApiOrigin();
export const assetUrl = (value) => value?.startsWith("/") ? `${apiOrigin}${value}` : value;

const api = axios.create({
    baseURL: `${apiOrigin}/api`,

    headers:{
        "Content-Type":"application/json",
    },

});


api.interceptors.request.use((config)=>{

    const token = localStorage.getItem("token");

    if(token){
        config.headers.Authorization = 
        `Bearer ${token}`;
    }

    return config;

});


export default api;
