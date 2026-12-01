import { useNavigate } from "react-router-dom";
import { endSession, signin } from "../services/authApi";
import { notifyAccountChanging, removeAccountStorageItem } from "../utils/accountStorage";

const useAuth = () => {

    const navigate = useNavigate();

    const login = async (formData) => {

        try {

            const data = await signin(formData);

            notifyAccountChanging();

            localStorage.setItem(
                "token",
                data.access_token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );

            // Start in a fresh conversation while preserving this account's history.
            removeAccountStorageItem("session_id");
            removeAccountStorageItem("active_chat_id");
            removeAccountStorageItem("axel_messages");

            navigate("/workspace");

            return data;

        } catch (error) {

            console.warn("Sign-in request failed", error.response?.status || error.name || "unknown");

            throw error;
        }
    };


    const logout = async () => {
        await endSession();

        navigate("/signin", { replace: true });
    };


    return {
        login,
        logout,
    };
};

export default useAuth;
