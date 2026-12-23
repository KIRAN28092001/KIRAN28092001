import type { Config } from "tailwindcss";

// Colors used by page markup read from CSS variables. Outside the app shell (the login and
// account pages) the variables hold the original values; inside `.app` they hold the warm
// workshop palette from src/styles/mca/adapt.css.
const v = (name: string) => `rgb(var(--tc-${name}) / <alpha-value>)`;
const zinc = Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((n) => [n, v(`zinc-${n}`)]));

export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  // Utilities are written for one element at a time, so they win over the shared component
  // classes from the stylesheets (for example `gap-3` over `.grid`).
  important: "#tc",
  theme: {
    extend: {
      colors: {
        zinc,
        brand: {
          yellow: v("yellow"),
          "yellow-dark": v("yellow-dark"),
          "yellow-light": "#FFE27A",
          charcoal: v("charcoal"),
          coal: v("coal"),
          cream: v("cream"),
          "cream-light": v("cream-light"),
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--tc-mono, ui-monospace)", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06)",
        panel: "0 10px 40px rgba(0,0,0,0.25)",
      },
    },
  },
  plugins: [],
} satisfies Config;
