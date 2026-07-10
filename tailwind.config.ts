import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
      colors: {
        ink: {
          DEFAULT: "#1C2430",
          light: "#2A3644",
          muted: "#5B6472",
        },
        brand: {
          DEFAULT: "#E8A33D",
          dark: "#C6832A",
          light: "#FBF0DC",
        },
        approve: {
          DEFAULT: "#1F9D6E",
          light: "#E3F6EE",
        },
        reject: {
          DEFAULT: "#E15252",
          light: "#FCEAEA",
        },
        canvas: "#F7F6F3",
      },
    },
  },
  plugins: [],
};
export default config;
