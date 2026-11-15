import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { bg: "rgb(var(--bg) / <alpha-value>)", card: "rgb(var(--card) / <alpha-value>)", ink: "rgb(var(--ink) / <alpha-value>)",
              mute: "rgb(var(--mute) / <alpha-value>)", line: "rgb(var(--line) / <alpha-value>)",
              brand: "#705CF6", graphite: "#17181C", ok: "#22C997", bad: "#F0616D" },
    borderRadius: { card: "22px", xl2: "24px" },
    fontFamily: { sans: ["Inter", "-apple-system", "SF Pro Display", "Segoe UI", "Roboto", "sans-serif"] },
  } },
  plugins: [],
} satisfies Config;
