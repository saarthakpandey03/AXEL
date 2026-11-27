import { useState } from "react";
import SocialLogin from "./SocialLogin";
import AuthFooter from "./AuthFooter";
import { Link } from "react-router-dom";

import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";

const SignInForm = () => {

    const [formData, setFormData] = useState({
        email: "",
        password: "",
        remember: false,
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const { login } = useAuth();


    // =========================
    // Input Change
    // =========================

    const handleChange = (e) => {

        const {
            name,
            value,
            type,
            checked,
        } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? checked
                    : value,
        }));

        if (errors.server) {
            setErrors((prev) => ({
                ...prev,
                server: "",
            }));
        }
    };


    // =========================
    // Submit
    // =========================

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!validate()) {
            return;
        }

        setLoading(true);

        try {

            await login(formData);

            setFormData({
                email: "",
                password: "",
                remember: false,
            });

        } catch (error) {

            const detail = error.response?.data?.detail;
            const message = Array.isArray(detail)
                ? detail.map((item) => item?.msg).filter(Boolean).join(", ")
                : detail;

            setErrors({
                server: message || (
                    error.response
                        ? "Login failed. Please check your email and password."
                        : "Backend server is not reachable. Please try again later."
                ),
            });

        } finally {

            setLoading(false);

        }
    };


    // =========================
    // Validation
    // =========================

    const validate = () => {

        const validationErrors = {};

        if (formData.email.trim() === "") {
            validationErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
            validationErrors.email = "Enter a valid email";
        }

        if (formData.password.trim() === "") {
            validationErrors.password = "Password is required";
        } else if (formData.password.length < 8) {
            validationErrors.password = "Password must be at least 8 characters";
        }

        setErrors(validationErrors);

        return Object.keys(validationErrors).length === 0;
    };


    return (

        <div className="relative flex w-full items-center justify-center lg:p-6">

            {/* =========================
                Editorial Card
            ========================= */}

            <div className="axel-auth-card relative z-20 w-full max-w-lg rounded-[28px] border border-[#E5E0D8] bg-white p-7 shadow-sm transition-colors duration-300 dark:border-[#36322E] dark:bg-[#242220] sm:p-10">

                <h2 className="text-3xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF]">
                    Welcome Back
                </h2>

                <p className="mt-2.5 text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                    Sign in to your minimal AI workspace and continue your conversations.
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="mt-8 space-y-5"
                >

                    {/* =========================
                        Email
                    ========================= */}

                    <div>

                        <label
                            htmlFor="email"
                            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#44403C] dark:text-[#D4CECA]"
                        >
                            Email Address
                        </label>

                        <div className="axel-auth-field group flex h-13 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                            <Mail
                                size={18}
                                className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                            />

                            <input
                                id="email"
                                type="email"
                                placeholder="name@example.com"
                                className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                                value={formData.email}
                                name="email"
                                onChange={handleChange}
                            />

                        </div>

                        {errors.email && (
                            <p className="mt-1.5 text-xs text-red-500">
                                {errors.email}
                            </p>
                        )}

                    </div>


                    {/* =========================
                        Password
                    ========================= */}

                    <div>

                        <label
                            htmlFor="password"
                            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#44403C] dark:text-[#D4CECA]"
                        >
                            Password
                        </label>

                        <div className="axel-auth-field group flex h-13 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                            <Lock
                                size={18}
                                className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                            />

                            <input
                                id="password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Enter password"
                                className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                                value={formData.password}
                                name="password"
                                onChange={handleChange}
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword(
                                        (prev) =>
                                            !prev
                                    )
                                }
                                className="ml-2 shrink-0 text-[#78716C] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:text-[#F5F3EF]"
                            >
                                {showPassword ? (
                                    <EyeOff size={18} />
                                ) : (
                                    <Eye size={18} />
                                )}
                            </button>

                        </div>

                        {errors.password && (
                            <p className="mt-1.5 text-xs text-red-500">
                                {errors.password}
                            </p>
                        )}

                    </div>


                    {/* =========================
                        Remember + Forgot
                    ========================= */}

                    <div className="flex items-center justify-between text-xs sm:text-sm">

                        <label className="flex items-center gap-2 text-[#78716C] dark:text-[#9E9790]">
                            <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-[#E5E0D8] accent-[#0F766E] dark:border-[#36322E]"
                                checked={formData.remember}
                                name="remember"
                                onChange={handleChange}
                            />
                            Remember me
                        </label>

                        <Link
                            to="/forgot-password"
                            className="font-medium text-[#0F766E] transition hover:text-[#0D645D] dark:text-[#14B8A6] dark:hover:text-[#2DD4BF]"
                        >
                            Forgot Password?
                        </Link>

                    </div>


                    {/* =========================
                        SERVER ERROR
                    ========================= */}

                    {errors.server && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                            {errors.server}
                        </div>
                    )}


                    {/* =========================
                        Continue
                    ========================= */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="axel-auth-submit group flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0D645D] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
                    >
                        {loading ? "Signing In..." : "Continue"}

                        {!loading && (
                            <ArrowRight
                                size={17}
                                className="transition-transform duration-200 group-hover:translate-x-1"
                            />
                        )}
                    </button>

                </form>


                {/* =========================
                    Divider
                ========================= */}

                <div className="my-7 flex items-center">
                    <div className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
                    <span className="mx-4 text-[11px] font-semibold tracking-wider uppercase text-[#78716C] dark:text-[#9E9790]">
                        OR
                    </span>
                    <div className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
                </div>


                {/* Social Login */}

                <SocialLogin />


                {/* Sign Up Link */}

                <p className="mt-7 text-center text-xs sm:text-sm text-[#78716C] dark:text-[#9E9790]">
                    Don't have an account?{" "}
                    <Link
                        to="/signup"
                        className="font-semibold text-[#0F766E] transition hover:text-[#0D645D] dark:text-[#14B8A6] dark:hover:text-[#2DD4BF]"
                    >
                        Create Account
                    </Link>
                </p>

                {/* Footer */}

                <AuthFooter />

            </div>

        </div>
    );
};

export default SignInForm;
