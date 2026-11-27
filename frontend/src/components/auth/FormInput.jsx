import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

const FormInput = ({
  label,
  type = "text",
  id,
  placeholder,
  icon: Icon,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  return (
    <div>

      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
        {label}
      </label>

      <div className="group flex h-14 items-center rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC]/60 px-5 transition-all duration-200 hover:border-[#DFD9CE] focus-within:border-[#0F766E] focus-within:bg-[#FAF9F6] focus-within:ring-3 focus-within:ring-[#0F766E]/15 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:hover:border-[#47423D] dark:focus-within:border-[#14B8A6] dark:focus-within:bg-[#181716] dark:focus-within:ring-[#14B8A6]/20">

        {Icon && <Icon size={18} className="text-[#78716C] transition group-focus-within:text-[#0F766E] dark:text-[#9E9790] dark:group-focus-within:text-[#14B8A6]" />}

        <input
          id={id}
          type={isPassword && showPassword ? "text" : type}
          placeholder={placeholder}
          className="ml-3 w-full bg-transparent text-[#1C1917] outline-none placeholder:text-[#78716C]/60 dark:text-[#F5F3EF] dark:placeholder:text-[#9E9790]/60"
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="text-[#78716C] transition hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:text-[#F5F3EF]"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}

      </div>

    </div>
  );
};

export default FormInput;