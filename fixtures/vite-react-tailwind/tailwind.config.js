/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7ff",
          100: "#d9edff",
          500: "#2b7fff",
          600: "#1a66e8",
          700: "#1552c2",
        },
      },
    },
  },
  plugins: [],
};
