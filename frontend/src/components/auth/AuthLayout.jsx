import AuthBranding from "./AuthBranding";
import ThemeToggle from "../ThemeToggle";
import BrandLogo from "../BrandLogo";

const AuthLayout = ({
  children,
  title,
  description,
  reverse = false,
}) => {
  return (
    <div className="axel-auth-shell relative min-h-screen overflow-hidden bg-[#FAF9F6] text-[#1C1917] transition-colors duration-300 dark:bg-[#181716] dark:text-[#F5F3EF]">

      {/* Subtle Warm Tints */}

      <div className="pointer-events-none absolute -left-40 top-0 h-[600px] w-[600px] rounded-full bg-[#0F766E]/5 blur-[160px] dark:bg-[#14B8A6]/8" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-[550px] w-[550px] rounded-full bg-[#EAE6DF]/30 blur-[160px] dark:bg-[#2B2825]/30" />

      {/* Top Controls */}

      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Mobile Logo */}

      <div className="absolute top-4 left-5 z-50 flex items-center gap-2 lg:hidden">
        <BrandLogo variant="full" className="h-14 w-14 shrink-0" />
        <p className="text-xs text-[#78716C] dark:text-[#9E9790]">Your AI Workspace</p>
      </div>

      <div className="relative grid min-h-screen lg:grid-cols-2">

        {/* Form Section */}

        <div className={`flex items-center justify-center px-5 py-24 sm:px-8 lg:px-16 ${reverse ? "order-2" : "order-2 lg:order-1"}`}>
          {children}
        </div>

        {/* Branding Section */}

        <div className={`relative overflow-hidden ${reverse ? "order-1" : "order-2"} hidden lg:flex`}>
          <AuthBranding title={title} description={description} />
        </div>

      </div>

    </div>
  );
};

export default AuthLayout;
