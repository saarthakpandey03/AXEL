import { useEffect, useState } from "react";
import {
  ArrowRight,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ThemeToggle from "../ThemeToggle";

const Navbar = () => {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState(null);

  // =====================================================
  // LOAD LOGGED-IN USER
  // =====================================================

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setUser(null);
      return;
    }

    const savedUser =
      localStorage.getItem("user") ||
      localStorage.getItem("current_user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error("Failed to parse user:", error);
        setUser(null);
      }
    }
  }, []);

  // =====================================================
  // GET USER INITIAL
  // =====================================================

  const getInitial = () => {
    if (!user) return "?";

    const name =
      user.name ||
      user.full_name ||
      user.username ||
      user.email ||
      "";

    return (
      name.trim().charAt(0).toUpperCase() || "?"
    );
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("current_user");
    localStorage.removeItem("session_id");

    setUser(null);
    setProfileOpen(false);
    setMenuOpen(false);

    navigate("/");
  };

  // =====================================================
  // AVATAR CLICK
  // =====================================================

  const handleAvatarClick = () => {
    setProfileOpen((prev) => !prev);
  };

  // =====================================================
  // CLOSE MOBILE MENU
  // =====================================================

  const closeMobileMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header
      className="axel-site-navbar
        fixed
        left-0
        top-0
        z-50
        w-full
        border-b
        border-[#E5E0D8]
        bg-[#FAF9F6]
        backdrop-blur-md
        transition-colors
        duration-300

        dark:border-[#36322E]
        dark:bg-[#181716]
      "
    >

      <div
        className="
          mx-auto
          max-w-7xl
          px-5

          sm:px-8
          lg:px-12
        "
      >

        {/* =================================================
            NAVBAR
        ================================================= */}

        <nav
          className="
            flex
            h-20
            items-center
            justify-between
          "
        >

          {/* =================================================
              LOGO
          ================================================= */}

          <Link
            to="/"
            onClick={() => {
              setMenuOpen(false);
              setProfileOpen(false);
            }}
            className="leading-tight group"
          >

            <h1
              className="
                text-2xl
                font-black
                tracking-tight
                text-[#1C1917]

                dark:text-[#F5F3EF]

                sm:text-3xl
              "
            >
              AXEL
            </h1>

            <p
              className="
                text-xs
                font-medium
                text-[#78716C]

                dark:text-[#9E9790]
              "
            >
              AI Workspace
            </p>

          </Link>


          {/* =================================================
              DESKTOP NAVIGATION
          ================================================= */}

          <div
            className="
              hidden
              items-center
              gap-8
              text-sm
              font-medium

              md:flex
              lg:gap-10
            "
          >

            <a
              href="#features"
              className="
                text-[#44403C]
                transition-colors
                hover:text-[#0F766E]

                dark:text-[#D4CECA]
                dark:hover:text-[#14B8A6]
              "
            >
              Features
            </a>

            <a
              href="#workflow"
              className="
                text-[#44403C]
                transition-colors
                hover:text-[#0F766E]

                dark:text-[#D4CECA]
                dark:hover:text-[#14B8A6]
              "
            >
              Docs
            </a>

            <a
              href="#contact"
              className="
                text-[#44403C]
                transition-colors
                hover:text-[#0F766E]

                dark:text-[#D4CECA]
                dark:hover:text-[#14B8A6]
              "
            >
              Contact
            </a>

            <a
              href="#about"
              className="
                text-[#44403C]
                transition-colors
                hover:text-[#0F766E]

                dark:text-[#D4CECA]
                dark:hover:text-[#14B8A6]
              "
            >
              About
            </a>

          </div>


          {/* =================================================
              RIGHT SIDE
          ================================================= */}

          <div
            className="
              flex
              items-center
              gap-3
            "
          >

            {/* =================================================
                LOGGED IN → AVATAR
            ================================================= */}

            {user ? (

              <div className="relative">

                <button
                  type="button"
                  onClick={handleAvatarClick}
                  title={
                    user.name ||
                    user.full_name ||
                    user.username ||
                    user.email ||
                    "Profile"
                  }
                  className="
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-full
                    bg-[#0F766E]
                    text-sm
                    font-bold
                    text-white
                    shadow-sm
                    transition-all
                    duration-200
                    hover:bg-[#0D645D]
                    focus:outline-none
                    focus:ring-2
                    focus:ring-[#0F766E]
                    focus:ring-offset-2

                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                    dark:hover:bg-[#2DD4BF]
                    dark:focus:ring-offset-[#181716]
                  "
                >
                  {getInitial()}
                </button>


                {/* =================================================
                    PROFILE DROPDOWN
                ================================================= */}

                {profileOpen && (

                  <div
                    className="
                      absolute
                      right-0
                      top-13
                      z-[100]
                      w-64
                      overflow-hidden
                      rounded-2xl
                      border
                      border-[#E5E0D8]
                      bg-white
                      p-2
                      shadow-xl

                      dark:border-[#36322E]
                      dark:bg-[#242220]
                    "
                  >

                    {/* USER INFO */}

                    <div
                      className="
                        border-b
                        border-[#E5E0D8]
                        px-3
                        py-3

                        dark:border-[#36322E]
                      "
                    >

                      <div
                        className="
                          flex
                          items-center
                          gap-3
                        "
                      >

                        <div
                          className="
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            bg-[#0F766E]
                            text-xs
                            font-bold
                            text-white

                            dark:bg-[#14B8A6]
                            dark:text-[#181716]
                          "
                        >
                          {getInitial()}
                        </div>

                        <div className="min-w-0">

                          <p
                            className="
                              truncate
                              text-sm
                              font-semibold
                              text-[#1C1917]

                              dark:text-[#F5F3EF]
                            "
                          >
                            {user.name ||
                              user.full_name ||
                              user.username ||
                              "User"}
                          </p>

                          <p
                            className="
                              mt-0.5
                              truncate
                              text-xs
                              text-[#78716C]

                              dark:text-[#9E9790]
                            "
                          >
                            {user.email || ""}
                          </p>

                        </div>

                      </div>

                    </div>


                    {/* LOGOUT BUTTON */}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="
                        mt-1
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-xl
                        px-3
                        py-2.5
                        text-sm
                        font-medium
                        text-red-600
                        transition-colors
                        duration-150
                        hover:bg-red-500/10

                        dark:text-red-400
                      "
                    >

                      <LogOut size={16} />

                      <span>
                        Logout
                      </span>

                    </button>

                  </div>

                )}

              </div>

            ) : (

              /* =================================================
                  NOT LOGGED IN → LOGIN BUTTON
              ================================================= */

              <Link
                to="/signin"
                className="
                  hidden
                  sm:block
                "
              >

                <button
                  type="button"
                  className="
                    flex
                    items-center
                    gap-2
                    rounded-full
                    bg-[#0F766E]
                    px-5
                    py-2.5
                    text-sm
                    font-semibold
                    text-white
                    shadow-sm
                    transition-all
                    duration-200
                    hover:bg-[#0D645D]

                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                    dark:hover:bg-[#2DD4BF]
                  "
                >

                  Log-in / Sign-up

                  <ArrowRight size={16} />

                </button>

              </Link>

            )}


            {/* THEME TOGGLE */}

            <ThemeToggle className="ml-1" />


            {/* =================================================
                MOBILE HAMBURGER
            ================================================= */}

            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="
                rounded-xl
                p-2
                text-[#44403C]
                transition-colors
                hover:bg-[#F3F1EC]

                dark:text-[#D4CECA]
                dark:hover:bg-[#2B2825]

                md:hidden
              "
            >

              {menuOpen ? (
                <X size={22} />
              ) : (
                <Menu size={22} />
              )}

            </button>

          </div>

        </nav>


        {/* =================================================
            MOBILE MENU
        ================================================= */}

        {menuOpen && (

          <div
            className="
              border-t
              border-[#E5E0D8]
              py-4

              dark:border-[#36322E]

              md:hidden
            "
          >

            <div
              className="
                flex
                flex-col
                gap-1
              "
            >

              <a
                href="#features"
                onClick={closeMobileMenu}
                className="
                  rounded-xl
                  px-4
                  py-2.5
                  text-sm
                  font-medium
                  text-[#44403C]
                  transition-colors
                  hover:bg-[#F3F1EC]

                  dark:text-[#D4CECA]
                  dark:hover:bg-[#2B2825]
                "
              >
                Features
              </a>

              <a
                href="#workflow"
                onClick={closeMobileMenu}
                className="
                  rounded-xl
                  px-4
                  py-2.5
                  text-sm
                  font-medium
                  text-[#44403C]
                  transition-colors
                  hover:bg-[#F3F1EC]

                  dark:text-[#D4CECA]
                  dark:hover:bg-[#2B2825]
                "
              >
                Docs
              </a>

              <a
                href="#contact"
                onClick={closeMobileMenu}
                className="
                  rounded-xl
                  px-4
                  py-2.5
                  text-sm
                  font-medium
                  text-[#44403C]
                  transition-colors
                  hover:bg-[#F3F1EC]

                  dark:text-[#D4CECA]
                  dark:hover:bg-[#2B2825]
                "
              >
                Contact
              </a>

              <a
                href="#about"
                onClick={closeMobileMenu}
                className="
                  rounded-xl
                  px-4
                  py-2.5
                  text-sm
                  font-medium
                  text-[#44403C]
                  transition-colors
                  hover:bg-[#F3F1EC]

                  dark:text-[#D4CECA]
                  dark:hover:bg-[#2B2825]
                "
              >
                About
              </a>


              {/* MOBILE LOGIN */}

              {!user && (

                <Link
                  to="/signin"
                  onClick={closeMobileMenu}
                  className="
                    mt-2
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    bg-[#0F766E]
                    px-4
                    py-3
                    font-semibold
                    text-white

                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                  "
                >

                  Log-in / Sign-up

                  <ArrowRight size={17} />

                </Link>

              )}


              {/* MOBILE LOGOUT */}

              {user && (

                <button
                  type="button"
                  onClick={handleLogout}
                  className="
                    mt-2
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    bg-red-500/10
                    px-4
                    py-3
                    font-semibold
                    text-red-600

                    dark:text-red-400
                  "
                >

                  <LogOut size={17} />

                  Logout

                </button>

              )}

            </div>

          </div>

        )}

      </div>

    </header>
  );
};

export default Navbar;
