import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Pencil,
  Check,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const Profile = ({onBack}) => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedUser =
      localStorage.getItem("user") ||
      localStorage.getItem("current_user");

    if (!savedUser) return;

    try {
      const parsedUser = JSON.parse(savedUser);

      setUser(parsedUser);

      setName(
        parsedUser.name ||
          parsedUser.full_name ||
          parsedUser.username ||
          ""
      );
    } catch (error) {
      console.error("Failed to load user:", error);
    }
  }, []);

  const getInitial = () => {
    const value =
      name ||
      user?.name ||
      user?.full_name ||
      user?.username ||
      user?.email ||
      "U";

    return value.trim().charAt(0).toUpperCase();
  };

  const handleSave = () => {
    if (!name.trim() || !user) return;

    const updatedUser = {
      ...user,
      name: name.trim(),
    };

    localStorage.setItem(
      "user",
      JSON.stringify(updatedUser)
    );

    localStorage.setItem(
      "current_user",
      JSON.stringify(updatedUser)
    );

    setUser(updatedUser);
    setName(updatedUser.name);
    setEditing(false);
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2000);
  };

  const handleCancel = () => {
    setName(
      user?.name ||
        user?.full_name ||
        user?.username ||
        ""
    );

    setEditing(false);
  };

  const handleLogout = () => {
    if (!window.confirm("Log out of AXEL?")) return;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("current_user");
    localStorage.removeItem("session_id");

    setUser(null);

    navigate("/");
  };

  return (
    <div
      className="
        min-h-0 flex-1 overflow-y-auto
        bg-[#FAF9F6]
        px-5
        py-4
        text-[#1C1917]
        transition-colors
        duration-200

        dark:bg-[#181716]
        dark:text-[#F5F3EF]

        sm:px-7 sm:py-5
      "
    >
      <div className="mx-auto max-w-xl">

        {/* Back */}

        <button
          type="button"
          onClick={onBack}
          className="
            mb-4
            flex
            items-center
            gap-2
            rounded-xl
            px-3
            py-2
            text-sm
            text-[#78716C]
            transition-colors
            hover:bg-[#EAE6DF]
            hover:text-[#1C1917]

            dark:text-[#9E9790]
            dark:hover:bg-[#2B2825]
            dark:hover:text-[#F5F3EF]
            cursor-pointer
          "
        >
          <ArrowLeft size={18} />
          Back to account
        </button>


        {/* Header */}

          <div className="mb-5">

          <h1
            className="
              text-2xl
              font-bold
              tracking-tight
              text-[#1C1917]

              dark:text-[#F5F3EF]

              sm:text-3xl
            "
          >
            Profile
          </h1>

          <p
            className="
              mt-2
              text-sm
              text-[#78716C]

              dark:text-[#9E9790]
            "
          >
            Manage your AXEL account information.
          </p>

        </div>


        {/* Profile Card */}

        <div
          className="
            overflow-hidden
            rounded-2xl
            border
            border-[#E5E0D8]
            bg-white
            shadow-xs

            dark:border-[#36322E]
            dark:bg-[#211F1D]
          "
        >

          {/* Profile Header */}

          <div
            className="
              flex
              flex-col
              items-center
              gap-5
              border-b
              border-[#E5E0D8]
              p-5 sm:p-6

              dark:border-[#36322E]

              sm:flex-row
            "
          >

            <div
              className="
                flex
                h-20
                w-20
                shrink-0
                items-center
                justify-center
                rounded-full
                bg-[#0F766E]
                text-3xl
                font-bold
                text-white
                shadow-sm
                dark:bg-[#14B8A6]
                dark:text-[#181716]
              "
            >
              {getInitial()}
            </div>

            <div className="text-center sm:text-left">

              <h2
                className="
                  text-xl
                  font-bold
                  text-[#1C1917]

                  dark:text-[#F5F3EF]
                "
              >
                {name || "User"}
              </h2>

              <p
                className="
                  mt-1
                  text-sm
                  text-[#78716C]

                  dark:text-[#9E9790]
                "
              >
                AXEL AI Workspace
              </p>

            </div>

          </div>


          {/* Form */}

          <div className="p-5 sm:p-6">

            {/* Name */}

            <div className="mb-4">

              <label
                className="
                  mb-2
                  block
                  text-sm
                  font-semibold
                  text-[#1C1917]

                  dark:text-[#F5F3EF]
                "
              >
                Full Name
              </label>

              <div className="relative">

                <User
                  size={18}
                  className="
                    absolute
                    left-4
                    top-1/2
                    -translate-y-1/2
                    text-[#78716C]
                    dark:text-[#9E9790]
                  "
                />

                <input
                  type="text"
                  value={name}
                  disabled={!editing}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  className={`
                    w-full
                    rounded-xl
                    border
                    py-3
                    pl-11
                    pr-4
                    text-[#1C1917]
                    outline-none
                    transition-colors

                    dark:text-[#F5F3EF]

                    ${
                      editing
                        ? `
                          border-[#0F766E]
                          bg-white
                          focus:ring-2
                          focus:ring-[#0F766E]/20

                          dark:border-[#14B8A6]
                          dark:bg-[#181716]
                          dark:focus:ring-[#14B8A6]/20
                        `
                        : `
                          border-[#E5E0D8]
                          bg-[#F3F1EC]/60

                          dark:border-[#36322E]
                          dark:bg-[#1E1C1A]
                        `
                    }
                  `}
                />

              </div>

            </div>


            {/* Email */}

            <div className="mb-5">

              <label
                className="
                  mb-2
                  block
                  text-sm
                  font-semibold
                  text-[#1C1917]

                  dark:text-[#F5F3EF]
                "
              >
                Email
              </label>

              <div className="relative">

                <Mail
                  size={18}
                  className="
                    absolute
                    left-4
                    top-1/2
                    -translate-y-1/2
                    text-[#78716C]
                    dark:text-[#9E9790]
                  "
                />

                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="
                    w-full
                    rounded-xl
                    border
                    border-[#E5E0D8]
                    bg-[#F3F1EC]/60
                    py-3
                    pl-11
                    pr-4
                    text-[#78716C]
                    outline-none

                    dark:border-[#36322E]
                    dark:bg-[#1E1C1A]
                    dark:text-[#9E9790]
                  "
                />

              </div>

            </div>


            {/* Buttons */}

            <div className="flex flex-wrap gap-3">

              {!editing ? (

                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="
                    flex
                    items-center
                    gap-2
                    rounded-xl
                    bg-[#0F766E]
                    px-5
                    py-3
                    text-sm
                    font-semibold
                    text-white
                    transition-colors
                    hover:bg-[#0D655E]
                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                    dark:hover:bg-[#0D9488]
                    cursor-pointer
                  "
                >
                  <Pencil size={17} />
                  Edit Name
                </button>

              ) : (

                <>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="
                      flex
                      items-center
                      gap-2
                      rounded-xl
                      bg-[#0F766E]
                      px-5
                      py-3
                      text-sm
                      font-semibold
                      text-white
                      transition-colors
                      hover:bg-[#0D655E]
                      dark:bg-[#14B8A6]
                      dark:text-[#181716]
                      dark:hover:bg-[#0D9488]
                      cursor-pointer
                    "
                  >
                    <Check size={17} />
                    Save Changes
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    className="
                      rounded-xl
                      border
                      border-[#E5E0D8]
                      px-5
                      py-3
                      text-sm
                      font-semibold
                      text-[#1C1917]
                      transition-colors
                      hover:bg-[#EAE6DF]

                      dark:border-[#36322E]
                      dark:text-[#F5F3EF]
                      dark:hover:bg-[#2B2825]
                      cursor-pointer
                    "
                  >
                    Cancel
                  </button>
                </>

              )}

            </div>


            {/* Success */}

            {saved && (
              <p
                className="
                  mt-4
                  text-sm
                  font-medium
                  text-[#0F766E]

                  dark:text-[#14B8A6]
                "
              >
                ✓ Profile updated successfully
              </p>
            )}

          </div>


          {/* Logout */}

          <div
            className="
              border-t
              border-[#E5E0D8]
              px-5 py-3

              dark:border-[#36322E]
            "
          >

            <button
              type="button"
              onClick={handleLogout}
              className="
                flex
                items-center
                gap-2
                rounded-xl
                px-4
                py-3
                text-sm
                font-semibold
                text-red-600
                transition-colors
                hover:bg-red-500/10

                dark:text-red-400
                dark:hover:bg-red-500/10
                cursor-pointer
              "
            >
              <LogOut size={18} />
              Logout
            </button>

          </div>

        </div>

      </div>
    </div>
  );
};

export default Profile;
