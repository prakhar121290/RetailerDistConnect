const { fontFamily } = require("tailwindcss/defaultTheme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "#EDE0D4",
        input: "#F4F1DE",
        ring: "#E07A5F",
        background: "#FDFBF7",
        foreground: "#3D405B",
        primary: {
          DEFAULT: "#E07A5F",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#81B29A",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "#F4F1DE",
          foreground: "#8D99AE",
        },
        accent: {
          DEFAULT: "#F2CC8F",
          foreground: "#3D405B",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#3D405B",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#3D405B",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["Manrope", "var(--font-sans)", ...fontFamily.sans],
        heading: ["Nunito", "var(--font-sans)", ...fontFamily.sans],
        mono: ["JetBrains Mono", "monospace"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #FDFBF7 0%, #F4F1DE 100%)',
        'card-hover': 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(224,122,95,0.05) 100%)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};