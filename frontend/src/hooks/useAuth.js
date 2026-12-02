import { useNavigate } from "react-router-dom";
import { endSession, signin } from "../services/authApi";
import {
    consumeSessionReturnContext,
    notifyAccountChanging,
    removeAccountStorageItem,
    setAccountStorageItem,
} from "../utils/accountStorage";

const useAuth = () => {

    const navigate = useNavigate();

    const login = async (formData) => {

        try {

            const data = await signin(formData);
            const returnContext = consumeSessionReturnContext(data.access_token);

            notifyAccountChanging();

            localStorage.setItem(
                "token",
                data.access_token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );

            if (returnContext) {
                if (returnContext.activeChatId) {
                    setAccountStorageItem("active_chat_id", returnContext.activeChatId);
                }
                navigate(returnContext.path, { replace: true });
            } else {
                // A normal sign-in starts in a fresh conversation while preserving history.
                removeAccountStorageItem("session_id");
                removeAccountStorageItem("active_chat_id");
                removeAccountStorageItem("axel_messages");
                navigate("/workspace");
            }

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
