import { FaGoogle, FaGithub } from "react-icons/fa";

const SocialLogin = ({
  onGoogle,
  onGithub,
}) => {
  return (
    <div className="grid grid-cols-1 gap-3">
      <button
        type="button"
        onClick={onGoogle}
        className="group flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#E5E0D8] bg-[#F3F1EC] text-sm font-semibold text-[#1C1917] transition-all duration-200 hover:bg-[#EAE6DF] hover:border-[#DFD9CE] dark:border-[#36322E] dark:bg-[#1E1C1A] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
      >
        <FaGoogle className="text-base text-red-500 transition-transform duration-200 group-hover:scale-105" />
        <span>Continue with Google</span>
      </button>
    </div>
  );
};

export default SocialLogin;
