import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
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
      fontFamily: {
        heading: ['Plus Jakarta Sans', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        medical: {
          blue: "hsl(var(--medical-blue))",
          teal: "hsl(var(--medical-teal))",
          navy: "hsl(var(--medical-navy))",
          light: "hsl(var(--medical-light))",
          green: "hsl(var(--medical-green))",
          red: "hsl(var(--medical-red))",
          orange: "hsl(var(--medical-orange))",
          purple: "hsl(var(--medical-purple))",
        },
        /* Parhez va harakat premium palette */
        pn: {
          "navy": "hsl(var(--pn-navy))",
          "deep": "hsl(var(--pn-deep))",
          "card": "hsl(var(--pn-card))",
          "ink": "hsl(var(--pn-ink))",
          "mute": "hsl(var(--pn-mute))",
          "food": "hsl(var(--pn-food))",
          "food-2": "hsl(var(--pn-food-2))",
          "food-deep": "hsl(var(--pn-food-deep))",
          "water": "hsl(var(--pn-water))",
          "water-2": "hsl(var(--pn-water-2))",
          "sport": "hsl(var(--pn-sport))",
          "sport-2": "hsl(var(--pn-sport-2))",
          "gold": "hsl(var(--pn-gold))",
          "xe": "hsl(var(--pn-xe))",
          "sugar": "hsl(var(--pn-sugar))",
          "protein": "hsl(var(--pn-protein))",
          "fat": "hsl(var(--pn-fat))",
          "ok": "hsl(var(--pn-ok))",
          "ai": "hsl(var(--pn-ai))",
        },
        /* Professional Color System */
        tech: {
          deep: "hsl(213, 73%, 15%)",      /* #0A2540 */
          mid: "hsl(216, 59%, 26%)",        /* #1B3A6B */
          electric: "hsl(214, 84%, 56%)",   /* #2F80ED */
          purple: "hsl(250, 100%, 69%)",    /* #7B61FF */
          success: "hsl(145, 63%, 42%)",    /* #27AE60 */
          warning: "hsl(32, 87%, 62%)",     /* #F2994A */
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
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
        scroll: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-33.33%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        scroll: "scroll 30s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
