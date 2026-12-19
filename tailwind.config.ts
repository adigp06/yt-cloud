import type { Config } from "tailwindcss";

const config: Config = {
  theme: {
    extend: {
      colors: {
        background: "#09090B",
        surface: "#121215",
        "surface-hover": "#18181B",
        border: "rgba(255, 255, 255, 0.08)",
        accent: {
          green: "#10B981",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
    },
  },
};

export default config;
