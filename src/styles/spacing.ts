// Spacing, radius and layout tokens. The design is built on a 20pt screen
// gutter with 44pt minimum touch targets.

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  xs: 4,
  sm: 7,
  md: 10,
  lg: 12,
  xl: 14,
  sheet: 20,
  pill: 999,
} as const;

export const layout = {
  /** Horizontal padding for screen content on phones. */
  screenGutter: 20,
  minTouchTarget: 44,
  /** Maximum width of single-column content on tablets and web. */
  contentMaxWidth: 640,
  /** Maximum width for two-column screens (game details, analysis). */
  wideContentMaxWidth: 1080,
  /** Maximum width for focused flows (onboarding, scanning). */
  focusedMaxWidth: 460,
} as const;

// Width breakpoints used by `useBreakpoint`.
//  - compact:  phones (the size the design was drawn at)
//  - medium:   large phones in landscape, small tablets
//  - expanded: tablets and desktop web, where navigation moves to a side rail
export const breakpoints = {
  medium: 600,
  expanded: 1024,
} as const;

/** Shared by rendered list cards and their loading placeholders. */
export const listCard = {
  radius:16,
  eventPadding:12,
  eventGap:12,
  eventSpacing:10,
  eventSaveWidth:48,
  gamePadding:14,
  recordedPaddingVertical:12,
  gameSpacing:12,
  dateWidth:64,
  dateRadius:12,
  datePaddingVertical:10,
} as const;
