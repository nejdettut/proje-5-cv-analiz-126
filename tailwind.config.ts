import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B1F3A",
          50: "#EEF3F9",
          100: "#D5E2F1",
          200: "#ABC4E3",
          600: "#173763",
          700: "#122C50",
          800: "#0B1F3A",
          900: "#071529",
        },
        brand: {
          DEFAULT: "#1E6FFF",
          hover: "#155CE0",
          light: "#EBF2FF",
        },
        surface: {
          DEFAULT: "#F5F7FA",
          card: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#FFC93C",
          dark: "#E5AD1B",
          light: "#FFF7DF",
        },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgba(11, 31, 58, 0.06), 0 1px 4px -1px rgba(11, 31, 58, 0.04)",
        card: "0 4px 20px -4px rgba(11, 31, 58, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
