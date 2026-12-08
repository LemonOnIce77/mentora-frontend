const canvas = "#F8F9FA";
const surface = "#FFFFFF";
const googleBlueDeep = "#1967D2";
const blueSoft = "#E8F0FE";
const slate = "#5F6368";
const cloudShadow = "#C4C6C7";

/**
 * Mentora Official Google Material Color Palette (60-30-10 Rule):
 * - 60% Google Grey Neutrals: canvas (#F8F9FA / Grey 50), surface (#FFFFFF), line (#DADCE0 / Grey 300), line-strong (#BDC1C6 / Grey 400)
 * - 30% Google Ink Hierarchy: ink (#202124 / Grey 900), ink-secondary (#3C4043 / Grey 800), ink-muted (#5F6368 / Grey 700)
 * - 10% Google 4-Color Accent & Semantic System:
 *   - Google Blue (Primary): #1967D2 / #1A73E8 / #174EA6 / #E8F0FE (Blue 50)
 *   - Google Green (Success): #137333 / #0D652D / #CEEAD6 / #E6F4EA
 *   - Google Yellow (Warning/Rating): #B06000 / #FBBC04 / #F29900 / #FDD663 / #FEEFC3 / #FEF7E0
 *   - Google Red (Danger): #C5221F / #A50E0E / #EA4335 / #FAD2CF / #FCE8E6
 *
 * @type {import("tailwindcss").Config}
 */
module.exports = {
  content: {
    relative: true,
    files: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  },
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: googleBlueDeep,
          hover: "#174EA6",
          accent: "#1A73E8",
          soft: blueSoft,
          tint: blueSoft,
          border: "#D2E3FC",
        },
        ink: {
          DEFAULT: "#202124",
          secondary: "#3C4043",
          muted: slate,
        },
        canvas,
        surface,
        line: "#DADCE0",
        "line-strong": "#BDC1C6",
        subtle: slate,
        "cloud-shadow": cloudShadow,
        success: {
          DEFAULT: "#137333",
          hover: "#0D652D",
          accent: "#1E8E3E",
          soft: "#CEEAD6",
          tint: "#E6F4EA",
        },
        danger: {
          DEFAULT: "#C5221F",
          hover: "#A50E0E",
          accent: "#EA4335",
          soft: "#FAD2CF",
          tint: "#FCE8E6",
        },
        warning: {
          DEFAULT: "#B06000",
          accent: "#B06000",
          highlight: "#FBBC04",
          stroke: "#F29900",
          border: "#FDD663",
          soft: "#FEEFC3",
          tint: "#FEF7E0",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "'Plus Jakarta Sans'",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "Roboto",
          "sans-serif",
        ],
        serif: [
          "var(--font-sans)",
          "'Plus Jakarta Sans'",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "var(--font-sans)",
          "'Plus Jakarta Sans'",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "Roboto",
          "sans-serif",
        ],
      },
      borderColor: ({ theme }) => ({ DEFAULT: theme("colors.line") }),
      boxShadow: {
        "cloud": `0 2px 4px ${cloudShadow}66, 0 6px 20px ${cloudShadow}40`,
        "soft-card": `0 1px 2px ${cloudShadow}55, 0 4px 16px ${cloudShadow}26`,
      },
    },
  },
  plugins: [],
};
