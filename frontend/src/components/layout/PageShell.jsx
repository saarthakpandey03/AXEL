import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../navbar/Navbar";
import Footer from "../landing/Footer";

const PageShell = ({ title, children }) => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (title) {
      document.title = `${title} — AXEL`;
    } else {
      document.title = "AXEL — AI Workspace";
    }
  }, [title]);

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace("#", "");
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#1C1917] transition-colors duration-300 dark:bg-[#181716] dark:text-[#F5F3EF]">
      <Navbar />
      <main className="flex-1 pt-20">{children}</main>
      <Footer />
    </div>
  );
};

export default PageShell;
