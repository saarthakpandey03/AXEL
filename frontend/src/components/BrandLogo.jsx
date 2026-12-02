import { useEffect, useState } from "react";
import { useSettings } from "../context/SettingsContext";

const getSystemDark = () => typeof window !== "undefined"
    && window.matchMedia?.("(prefers-color-scheme: dark)").matches;

const logoAssets = {
    full: {
        light: "/brand/axel-full-light.webp",
        dark: "/brand/axel-full-dark.webp",
    },
    symbol: {
        light: "/brand/axel-symbol-light.webp",
        dark: "/brand/axel-symbol-dark.webp",
    },
};

export default function BrandLogo({ variant = "full", className = "", alt }) {
    const { theme } = useSettings();
    const [systemDark, setSystemDark] = useState(getSystemDark);

    useEffect(() => {
        if (theme !== "system" || !window.matchMedia) return undefined;
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const update = (event) => setSystemDark(event.matches);
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, [theme]);

    const dark = theme === "dark" || (theme === "system" && systemDark);
    const source = logoAssets[variant] || logoAssets.full;

    return (
        <img
            src={dark ? source.dark : source.light}
            alt={alt ?? (variant === "symbol" ? "AXEL monogram" : "AXEL")}
            className={`object-contain ${className}`}
            draggable="false"
            decoding="async"
        />
    );
}
