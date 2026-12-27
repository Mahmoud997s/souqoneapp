import { Typography } from '../../constants/typography'

/** The home's sizes, in points, drawn on a screen 430 wide. */
export const HOME = {
  /** From the screen's edge to everything on the page. */
  side: 16,

  header: {
    top: 6,
    bottom: 7,
    gap: 12,
    nameWidth: 89,
    nameHeight: 25,
    /** Between the name and the place beside it. */
    nameGap: 10,
    placeText: Typography.label.bold,
    /** The place stands this much lower than the middle of the row, on the line of the name's letters. */
    placeDrop: 3,
    placeGap: 4,
    pin: 14,
    chevron: 12,
    button: 48,
    buttonIcon: 22,
    buttonGap: 8,
  },

  rings: {
    top: 6,
    bottom: 12,
    after: 16,
    gap: 10,
    size: 66,
    edge: 2,
    icon: 27,
    labelGap: 7,
    label: Typography.small.bold,
  },

  banner: {
    /** Of the screen's width, so a card keeps its place on a narrower phone. */
    widthShare: 384 / 430,
    height: 116,
    radius: 20,
    gap: 10,
    side: 18,
    title: Typography.heading.heavy,
    text: Typography.small.regular,
    action: 32,
    actionTop: 4,
    actionText: Typography.label.heavy,
    actionIcon: 16,
    /** The picture behind the words, as it is drawn. */
    scene: { width: 384, height: 116 },
    /** The person stands on the card's lower edge, taller than the card, in the middle of the picture's rings. */
    person: { height: 128, middle: 77 },
    /** Room under the card for its shadow, which the row would cut. */
    shadowRoom: 18,
    dot: 6,
    dotShown: 20,
    dotsTop: 10,
    /** The row turns to the next banner by itself, and later than that once a finger has left it. */
    turnEveryMs: 5500,
    turnAfterTouchMs: 6000,
    after: 20,
  },

  grid: {
    after: 22,
    large: { height: 90, radius: 20, gap: 10, label: Typography.lead.heavy },
    small: { height: 70, radius: 16, gap: 8, label: Typography.label.bold },
    rowGap: 12,
    labelTop: 5,
  },

  /** A titled part of the page. */
  block: {
    title: Typography.heading.heavy,
    titleIcon: 20,
    titleAfter: 7,
    seeAll: Typography.label.bold,
    seeAllIcon: 14,
  },

  quickPicks: { gap: 14, after: 26, glow: { top: 16, bottom: 26 } },
  nearby: { gap: 14, after: 22 },
  operators: { gap: 10, after: 22, shadow: { top: 10, bottom: 20 }, online: Typography.tiny.bold, onlineDot: 6 },

  brands: {
    box: 62,
    radius: 18,
    gap: 20,
    labelGap: 7,
    label: Typography.small.bold,
    titleAfter: 9,
    after: 24,
  },

  ownListing: {
    radius: 14,
    padding: 12,
    icon: 36,
    title: Typography.label.heavy,
    text: Typography.tiny.regular,
    after: 20,
  },

  feed: {
    /** From the title to the filters. Their own row adds the rest. */
    titleAfter: 5,
    rowGap: 14,
  },

  /** An error, or nothing to show. */
  state: {
    /** Tall enough to stand in the middle of the screen under the filters. */
    emptyHeight: 579,
  },

  filters: {
    paddingX: 16,
    paddingY: 4,
    gap: 8,
    text: Typography.label.bold,
    after: 7,
  },

  stickyBar: {
    height: 54,
    /** How far up the page is before the sections stick to its top. */
    categoriesFrom: 160,
    /** Between the bar and the first ad, at the furthest a page with few ads can always be scrolled. */
    beforeFeed: 14,
    slideMs: 220,
    fadeMs: 180,
  },

  newAds: {
    text: Typography.small.heavy,
    /** Under the sticky bar. */
    top: 14,
    /** The room it takes under the header while the page is at its top. */
    room: 46,
  },

  /** The sheet that changes the home's place. */
  placeSheet: {
    or: { around: 16, gap: 12, text: Typography.small.bold },
    tile: { height: 48, paddingX: 14, radius: 12, gap: 8, text: Typography.label.bold, check: 16 },
  },

  /** The lights of the page. */
  motion: {
    /** One turn of the light on a quick pick's edge. */
    turnMs: 3200,
  },

  /** The next page is asked for with this much left to scroll. */
  loadMoreAt: 500,
} as const
