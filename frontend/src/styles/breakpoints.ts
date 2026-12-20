// Aceleași valori ca în tokens.css, pentru cod TS (ex. window.matchMedia).
export const breakpoints = {
  mobileMax: 767,
  tabletMin: 768,
  desktopMin: 1280,
} as const

export const media = {
  mobile: `(max-width: ${breakpoints.mobileMax}px)`,
  tablet: `(min-width: ${breakpoints.tabletMin}px) and (max-width: ${breakpoints.desktopMin - 1}px)`,
  desktop: `(min-width: ${breakpoints.desktopMin}px)`,
} as const
