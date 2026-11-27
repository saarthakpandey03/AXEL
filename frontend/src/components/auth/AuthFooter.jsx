import { Link } from "react-router-dom";

const AuthFooter = () => {
  return (
    <p className="mt-8 text-center text-xs leading-5 text-[#78716C] dark:text-[#9E9790]">
      By continuing, you agree to AXEL's{" "}
      <Link
        to="/terms"
        className="font-medium text-[#1C1917] underline decoration-[#E5E0D8] underline-offset-2 transition hover:text-[#0F766E] dark:text-[#F5F3EF] dark:decoration-[#36322E] dark:hover:text-[#14B8A6]"
      >
        Terms
      </Link>
      {" "}and{" "}
      <Link
        to="/privacy"
        className="font-medium text-[#1C1917] underline decoration-[#E5E0D8] underline-offset-2 transition hover:text-[#0F766E] dark:text-[#F5F3EF] dark:decoration-[#36322E] dark:hover:text-[#14B8A6]"
      >
        Privacy Policy
      </Link>
    </p>
  );
};

export default AuthFooter;
