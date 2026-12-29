import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        cf: {
          canvas: "rgb(var(--cf-canvas) / <alpha-value>)",
          surface: "rgb(var(--cf-surface) / <alpha-value>)",
          elevated: "rgb(var(--cf-elevated) / <alpha-value>)",
          inset: "rgb(var(--cf-inset) / <alpha-value>)",
          line: "rgb(var(--cf-line) / <alpha-value>)",
          strong: "rgb(var(--cf-strong) / <alpha-value>)",
          ink: "rgb(var(--cf-ink) / <alpha-value>)",
          muted: "rgb(var(--cf-muted) / <alpha-value>)",
          subtle: "rgb(var(--cf-subtle) / <alpha-value>)",
          accent: "rgb(var(--cf-accent) / <alpha-value>)",
          "accent-hover": "rgb(var(--cf-accent-hover) / <alpha-value>)",
          "accent-light": "rgb(var(--cf-accent-light) / <alpha-value>)",
          orchid: "rgb(var(--cf-orchid) / <alpha-value>)",
          ok: "rgb(var(--cf-ok) / <alpha-value>)",
          warn: "rgb(var(--cf-warn) / <alpha-value>)",
          err: "rgb(var(--cf-err) / <alpha-value>)",
          info: "rgb(var(--cf-info) / <alpha-value>)",
        },
      },
      keyframes: {
        "dash-flow": {
          "0%": { strokeDashoffset: "24" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        "dash-flow": "dash-flow 1.4s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
