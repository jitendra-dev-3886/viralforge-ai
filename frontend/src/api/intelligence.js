import api from "./axios";

export async function researchTopic(data) {
    const response = await api.post("/intelligence/research", data);
    return response.data;
}
