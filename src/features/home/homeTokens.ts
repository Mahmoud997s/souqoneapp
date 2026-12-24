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
    nameGap: 12,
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
    white: 2.5,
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

  /** The offline bar over the page. */
  offline: { height: 44, radius: 14, icon: 28, text: Typography.label.bold, after: 10 },

  /** Loading, an error, nothing to show and the end of the feed. */
  state: {
    width: 288,
    art: 208,
    smallArt: 88,
    title: Typography.heading.heavy,
    text: Typography.label.regular,
    button: 48,
    panelRadius: 20,
    panelPadding: 32,
    /** Tall enough to stand in the middle of the screen under the filters. */
    emptyHeight: 579,
    loadingMore: 76,
  },

  /** The turning circle over the page while it is pulled down. */
  pull: { circle: 36, icon: 20, turn: 4 },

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
    radius: 24,
    padding: 20,
    bottom: 32,
    handle: { width: 40, height: 4, after: 16 },
    title: Typography.heading.heavy,
    titleAfter: 13,
    close: 36,
    closeIcon: 16,
    row: { height: 68, radius: 16, paddingX: 12, gap: 12, circle: 44, icon: 20, title: Typography.body.heavy, text: Typography.small.regular, end: 16 },
    action: { height: 40, paddingX: 16, radius: 12, text: Typography.label.bold },
    or: { around: 16, gap: 12, text: Typography.small.bold },
    tile: { height: 48, paddingX: 14, radius: 12, gap: 8, text: Typography.label.bold, check: 16 },
    fadeMs: 200,
    slideMs: 250,
  },

  /** The lights of the page. */
  motion: {
    /** One turn of the light on a quick pick's edge. */
    turnMs: 3200,
    /** The light over a photo: how long it takes to pass, and how long until the next on the quick picks. */
    glowMs: 1300,
    glowRestMs: 2000,
    /** From one light over the sections' pictures to the next. The banners' comes with it. */
    tilesGlowEveryMs: 30_000,
  },

  /** The next page is asked for with this much left to scroll. */
  loadMoreAt: 500,
} as const
