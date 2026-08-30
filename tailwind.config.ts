import type { Config } from "tailwindcss";

/**
 * Torque — "control room" system.
 *
 * A near-black cool base with a single high-voltage signal colour (aqua) for
 * anything healthy or interactive, violet as a secondary accent for scheduled
 * / preventive work, coral for faults and amber for warnings. Surfaces are
 * layered rather than outlined: deck < panel < raised < overlay.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        deck: {
          DEFAULT: "#08090D",
          deep: "#050609",
        },
        panel: "#0E1117",
        raised: "#151A22",
        overlay: "#1B222C",
        edge: {
          DEFAULT: "#1E242E",
          lit: "#2C3542",
          bright: "#3D4959",
        },
        fg: {
          DEFAULT: "#E6EBF2",
          dim: "#8B98A8",
          faint: "#5A6675",
        },
        signal: {
          DEFAULT: "#46E5C4",
          deep: "#22C4A6",
          dark: "#0E3A33",
        },
        flux: {
          DEFAULT: "#8B7CF6",
          deep: "#6D5CE0",
          dark: "#241F45",
        },
        alert: {
          DEFAULT: "#FF6B5B",
          deep: "#E04B3B",
          dark: "#3D1A17",
        },
        warn: {
          DEFAULT: "#FFB347",
          deep: "#E09429",
          dark: "#3A2A12",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "14px",
        "2xl": "20px",
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.9)",
        lift: "0 24px 60px -28px rgba(0,0,0,0.95), 0 0 0 1px rgba(255,255,255,0.05)",
        "glow-signal": "0 0 0 1px rgba(70,229,196,0.28), 0 0 32px -6px rgba(70,229,196,0.45)",
        "glow-alert": "0 0 0 1px rgba(255,107,91,0.30), 0 0 32px -6px rgba(255,107,91,0.45)",
        "glow-flux": "0 0 0 1px rgba(139,124,246,0.28), 0 0 32px -6px rgba(139,124,246,0.42)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "none" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96) translateY(8px)" },
          to: { opacity: "1", transform: "none" },
        },
        "slide-left": {
          from: { opacity: "0", transform: "translateX(24px)" },
          to: { opacity: "1", transform: "none" },
        },
        "slide-up-sheet": {
          from: { transform: "translateY(100%)" },
          to: { transform: "none" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 var(--ring-color)" },
          "70%": { boxShadow: "0 0 0 8px transparent" },
          "100%": { boxShadow: "0 0 0 0 transparent" },
        },
        sweep: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(400%)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(0,-18px,0) scale(1.06)" },
        },
        "bar-grow": {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "fade-in": "fade-in 0.5s ease both",
        "scale-in": "scale-in 0.35s cubic-bezier(0.16,1,0.3,1) both",
        "slide-left": "slide-left 0.45s cubic-bezier(0.16,1,0.3,1) both",
        "slide-up-sheet": "slide-up-sheet 0.35s cubic-bezier(0.16,1,0.3,1) both",
        shimmer: "shimmer 1.6s infinite",
        "pulse-ring": "pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite",
        sweep: "sweep 2.8s cubic-bezier(0.4,0,0.2,1) infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        drift: "drift 16s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
