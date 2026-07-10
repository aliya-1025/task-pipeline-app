import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#2E5C8A",
          dark: "#1F3F5F",
          light: "#EAF1F8",
        },
      },
    },
  },
  plugins: [],
};
export default config;
