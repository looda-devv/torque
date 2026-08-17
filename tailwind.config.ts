import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#14181C",
          panel: "#1B2026",
          raised: "#232A31",
          line: "#323B44",
        },
        paper: {
          DEFAULT: "#E9E5DB",
          dim: "#9CA6AE",
          faint: "#6B7680",
        },
        amber: {
          DEFAULT: "#F0A840",
          dim: "#C98A2E",
          50: "#FDF3E3",
        },
        rust: {
          DEFAULT: "#D2531E",
          dim: "#A8431A",
          50: "#FBE9DF",
        },
        moss: {
          DEFAULT: "#5C9A6B",
          dim: "#437450",
          50: "#E4F0E6",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
