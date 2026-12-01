import api from "./api";
import { clearAuthenticationStorage } from "../utils/accountStorage";

export const signup = async(data) =>{
    const response = await api.post(
        "/auth/signup",
        data
    );
    return response.data;
};

export const signin = async(data) => {
    const response = await api.post(
        "/auth/signin",
        data
    );
    return response.data;
};

export const endSession = async () => {
    try {
        await api.post("/auth/logout", {});
    } catch {
        // Clear local credentials even if the backend is unreachable.
    } finally {
        clearAuthenticationStorage();
    }
};
