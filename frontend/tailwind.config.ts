import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bull: {
          DEFAULT: "#16a34a",
          light: "#bbf7d0",
          bg: "#052e16",
          border: "#166534",
        },
        bear: {
          DEFAULT: "#dc2626",
          light: "#fecaca",
          bg: "#2d0a0a",
          border: "#991b1b",
        },
        synth: {
          DEFAULT: "#ca8a04",
          light: "#fef08a",
          bg: "#1c1500",
          border: "#854d0e",
        },
      },
    },
  },
  plugins: [],
};

export default config;
