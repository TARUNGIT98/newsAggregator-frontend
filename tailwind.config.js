/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Green is the main colour; orange is a dash for streaks, live dots and highlights.
        brand: { DEFAULT: "#166534", light: "#15803D", deep: "#14532D", soft: "#DCFCE7" },
        dash: { DEFAULT: "#F97316", text: "#C2410C", deep: "#9A3412", soft: "#FFEDD5", tint: "#FFF7ED", line: "#FED7AA" },
        ink: "#10231A",
        body: "#33473C",
        muted: "#4A5D52",
        line: "#E2ECE5",
      },
      fontFamily: {
        display: ['"Times New Roman"', "Times", "serif"],
        grotesk: ['"Space Grotesk"', "Inter", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        bump: {
          "0%": { boxShadow: "0 0 0 0 rgba(21,128,61,0.45)", transform: "translateY(-6px)" },
          "100%": { boxShadow: "0 0 0 14px rgba(21,128,61,0)", transform: "translateY(0)" },
        },
      },
      animation: {
        rise: "rise .35s ease-out",
        bump: "bump 1.2s ease-out",
      },
    },
  },
  plugins: [],
};
