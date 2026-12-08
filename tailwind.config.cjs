const canvas = "#F8F9FA";
const surface = "#FFFFFF";
const googleBlueDeep = "#1967D2";
const blueSoft = "#E8F0FE";
const blueTint = "#F3F7FE";
const slate = "#5F6368";
const cloudShadow = "#C4C6C7";

/**
 * Mentora Color Architecture (60-30-10 Composition Rule):
 * - 60% Neutral Canvas & Surfaces: canvas (#F8F9FA), surface (#FFFFFF), line (#DADCE0), line-strong (#BDC1C6)
 * - 30% Ink & Hierarchy: ink (#202124), ink-secondary (#3C4043), ink-muted (#5F6368)
 * - 10% Brand Accent & Semantic Status: primary (#1967D2) + semantic success / warning / danger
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
          hover: "#1557B0",
          accent: "#1A73E8",
          soft: blueSoft,
          tint: blueTint,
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
          hover: "#0F5C28",
          soft: "#CEEAD6",
          tint: "#F4FBF6",
        },
        danger: {
          DEFAULT: "#A50E0E",
          hover: "#840B0B",
          accent: "#EA4335",
          soft: "#FAD2CF",
          tint: "#FEF4F3",
        },
        warning: {
          DEFAULT: "#92400E",
          accent: "#92400E",
          highlight: "#FBBC04",
          stroke: "#D97706",
          border: "#F5D061",
          soft: "#FEEFC3",
          tint: "#FFFAEB",
        },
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
