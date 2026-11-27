import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
} from "lucide-react";

import SocialLogin from "./SocialLogin";
import AuthFooter from "./AuthFooter";

import { signup } from "../../services/authApi";


const SignUpForm = () => {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        terms: false,
    });

    const [errors, setErrors] = useState({});

    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);


    // =========================
    // Handle Change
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

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: "",
            }));
        }

        if (errors.server) {
            setErrors((prev) => ({
                ...prev,
                server: "",
            }));
        }
    };


    // =========================
    // Validation
    // =========================

    const validate = () => {

        const validationErrors = {};

        if (!formData.name.trim()) {
            validationErrors.name = "Full name is required";
        } else if (formData.name.trim().length < 2) {
            validationErrors.name = "Enter a valid name";
        }

        if (!formData.email.trim()) {
            validationErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
            validationErrors.email = "Enter a valid email";
        }

        if (!formData.password) {
            validationErrors.password = "Password is required";
        } else if (formData.password.length < 8) {
            validationErrors.password = "Password must be at least 8 characters";
        }

        if (!formData.confirmPassword) {
            validationErrors.confirmPassword = "Please confirm your password";
        } else if (formData.password !== formData.confirmPassword) {
            validationErrors.confirmPassword = "Passwords do not match";
        }

        if (!formData.terms) {
            validationErrors.terms = "You must agree to the Terms of Service";
        }

        setErrors(validationErrors);

        return Object.keys(validationErrors).length === 0;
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

            const data = await signup({
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password,
            });

            if (data?.access_token) {
                localStorage.setItem(
                    "token",
                    data.access_token
                );
            }

            if (data?.user) {
                localStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );
            }

            navigate("/signin");

        } catch (error) {

            const detail = error?.response?.data?.detail;

            let message = "Unable to create account.";

            if (typeof detail === "string") {
                message = detail;
            }

            if (Array.isArray(detail)) {
                message = detail
                    .map((item) => item?.msg)
                    .filter(Boolean)
                    .join(", ");
            }

            if (!error?.response) {
                message = "Backend server is not reachable.";
            }

            setErrors({
                server: message,
            });

        } finally {

            setLoading(false);

        }
    };


    return (

        <div className="axel-auth-card relative z-20 w-full max-w-lg rounded-[28px] border border-[#E5E0D8] bg-white p-7 shadow-sm transition-colors duration-300 dark:border-[#36322E] dark:bg-[#242220] sm:p-9">

            {/* =========================
                Header
            ========================= */}

            <h2 className="text-3xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF]">
                Create Account
            </h2>

            <p className="mt-2 text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                Join AXEL and start chatting with documents, codebases and videos.
            </p>

            <form
                onSubmit={handleSubmit}
                className="mt-7 space-y-4"
            >

                {/* =========================
                    Full Name
                ========================= */}

                <div>

                    <label
                        htmlFor="name"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#44403C] dark:text-[#D4CECA]"
                    >
                        Full Name
                    </label>

                    <div className="axel-auth-field group flex h-12.5 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                        <User
                            size={18}
                            className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                        />

                        <input
                            id="name"
                            name="name"
                            type="text"
                            placeholder="John Doe"
                            value={formData.name}
                            onChange={handleChange}
                            className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                        />

                    </div>

                    {errors.name && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.name}
                        </p>
                    )}

                </div>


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

                    <div className="axel-auth-field group flex h-12.5 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                        <Mail
                            size={18}
                            className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                        />

                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="name@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                        />

                    </div>

                    {errors.email && (
                        <p className="mt-1 text-xs text-red-500">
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

                    <div className="axel-auth-field group flex h-12.5 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                        <Lock
                            size={18}
                            className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                        />

                        <input
                            id="password"
                            name="password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="At least 8 characters"
                            value={formData.password}
                            onChange={handleChange}
                            className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                        />

                        <button
                            type="button"
                            onClick={() =>
                                setShowPassword(
                                    (prev) => !prev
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
                        <p className="mt-1 text-xs text-red-500">
                            {errors.password}
                        </p>
                    )}

                </div>


                {/* =========================
                    Confirm Password
                ========================= */}

                <div>

                    <label
                        htmlFor="confirmPassword"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#44403C] dark:text-[#D4CECA]"
                    >
                        Confirm Password
                    </label>

                    <div className="axel-auth-field group flex h-12.5 items-center rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] px-4 transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/20 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:focus-within:border-[#14B8A6]">

                        <Lock
                            size={18}
                            className="shrink-0 text-[#78716C] transition-colors group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]"
                        />

                        <input
                            id="confirmPassword"
                            name="confirmPassword"
                            type={
                                showConfirmPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Re-enter password"
                            value={
                                formData.confirmPassword
                            }
                            onChange={handleChange}
                            className="ml-3 w-full bg-transparent text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                        />

                        <button
                            type="button"
                            onClick={() =>
                                setShowConfirmPassword(
                                    (prev) => !prev
                                )
                            }
                            className="ml-2 shrink-0 text-[#78716C] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:text-[#F5F3EF]"
                        >
                            {showConfirmPassword ? (
                                <EyeOff size={18} />
                            ) : (
                                <Eye size={18} />
                            )}
                        </button>

                    </div>

                    {errors.confirmPassword && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.confirmPassword}
                        </p>
                    )}

                </div>


                {/* =========================
                    Terms
                ========================= */}

                <div className="pt-1">

                    <label className="flex items-start gap-2.5 text-xs text-[#78716C] dark:text-[#9E9790]">

                        <input
                            type="checkbox"
                            name="terms"
                            checked={formData.terms}
                            onChange={handleChange}
                            className="mt-0.5 h-4 w-4 rounded border-[#E5E0D8] accent-[#0F766E] dark:border-[#36322E]"
                        />

                        <span>
                            I agree to the{" "}
                            <span className="cursor-pointer font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                                Terms
                            </span>{" "}
                            and{" "}
                            <span className="cursor-pointer font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                                Privacy Policy
                            </span>
                        </span>

                    </label>

                    {errors.terms && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.terms}
                        </p>
                    )}

                </div>


                {/* =========================
                    Server Error
                ========================= */}

                {errors.server && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                        {errors.server}
                    </div>
                )}


                {/* =========================
                    Create Account
                ========================= */}

                <button
                    type="submit"
                    disabled={loading}
                    className="axel-auth-submit group flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0D645D] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
                >
                    {loading ? "Creating Account..." : "Create Account"}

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

            <div className="my-6 flex items-center">
                <div className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
                <span className="mx-4 text-[11px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">
                    OR
                </span>
                <div className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
            </div>

            <SocialLogin />

            {/* =========================
                Sign In Link
            ========================= */}

            <p className="mt-6 text-center text-xs sm:text-sm text-[#78716C] dark:text-[#9E9790]">
                Already have an account?{" "}
                <Link
                    to="/signin"
                    className="font-semibold text-[#0F766E] transition hover:text-[#0D645D] dark:text-[#14B8A6] dark:hover:text-[#2DD4BF]"
                >
                    Sign In
                </Link>
            </p>

            <AuthFooter />

        </div>
    );
};

export default SignUpForm;
