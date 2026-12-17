import localFont from "next/font/local"

/**
 * Rounded, chunky game font (Fredoka, SIL OFL) used for the island's UI and painted signs.
 * Self-hosted so builds never depend on fetching Google Fonts.
 */
export const gameFont = localFont({
  src: [{ path: "./fonts/fredoka-latin.woff2", weight: "500 700", style: "normal" }],
  display: "swap",
  fallback: ["ui-rounded", "system-ui", "sans-serif"],
})
