import { useNavigate } from "react-router-dom";
import { signin } from "../services/authApi";

const useAuth = () => {

    const navigate = useNavigate();

    const login = async (formData) => {

        try {

            const data = await signin(formData);

            localStorage.setItem(
                "token",
                data.access_token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );

            // Start the authenticated workspace in a fresh conversation while
            // retaining the user's saved recent chats.
            localStorage.removeItem("session_id");
            localStorage.removeItem("active_chat_id");
            localStorage.removeItem("axel_messages");
            const userId = data.user?.id || data.user?._id || data.user?.email;
            if (userId) localStorage.removeItem(`axel_session_${userId}`);

            navigate("/workspace");

            return data;

        } catch (error) {

            console.log(
                "LOGIN ERROR:",
                error.response?.data
            );

            throw error;
        }
    };


    const logout = () => {

        // Sirf authentication data remove karo
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        // Chats ko DON'T remove karo
        // axel_messages
        // axel_recent_chats
        // session_id

        navigate("/signin", { replace: true });
    };


    return {
        login,
        logout,
    };
};

export default useAuth;
