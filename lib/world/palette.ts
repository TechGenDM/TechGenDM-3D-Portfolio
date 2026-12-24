/** The same values as the CSS theme in globals.css, for use inside the scene. */
export const palette = {
  ink: "#070A14",
  abyss: "#0E1530",
  gunmetal: "#2A3350",
  ice: "#DCE6FF",
  haze: "#93A0C4",
  signal: "#6C8CFF",
  ember: "#FFB36B",
} as const;

/** Language columns, largest share first. The Work page uses the same colours in its list. */
export const shareColors = [palette.ember, palette.signal, "#B79BFF", palette.ice, "#5E6B94"] as const;

export const FLOOR_Y = -1.72;
