/** The home's sizes, in points, drawn on a screen 430 wide. */
export const HOME = {
  /** From the screen's edge to everything on the page. */
  side: 16,

  header: {
    top: 6,
    bottom: 10,
    gap: 12,
    nameWidth: 103,
    nameHeight: 29,
    placeText: 12.5,
    placeLine: 20,
    placeGap: 4,
    pin: 14,
    chevron: 12,
    button: 48,
    buttonIcon: 22,
    buttonGap: 8,
  },

  rings: {
    top: 6,
    bottom: 14,
    after: 16,
    gap: 10,
    size: 66,
    edge: 3,
    white: 2.5,
    icon: 27,
    labelGap: 8,
    label: 12,
    labelLine: 18,
  },

  banner: {
    /** Of the screen's width, so a card keeps its place on a narrower phone. */
    widthShare: 384 / 430,
    height: 116,
    radius: 20,
    gap: 10,
    side: 18,
    title: 19,
    titleLine: 28,
    text: 12,
    textLine: 18,
    textTop: 2,
    action: 32,
    actionTop: 8,
    actionText: 13,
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
    turnEveryMs: 4500,
    turnAfterTouchMs: 6000,
    after: 20,
  },

  grid: {
    after: 24,
    large: { height: 90, radius: 20, gap: 10, label: 15, labelLine: 22 },
    small: { height: 70, radius: 16, gap: 8, label: 12.5, labelLine: 19 },
    rowGap: 14,
    labelTop: 7,
  },

  /** A titled part of the page. */
  block: {
    title: 18,
    titleLine: 28,
    titleIcon: 20,
    titleAfter: 10,
    seeAll: 12.5,
    seeAllLine: 20,
    seeAllIcon: 14,
  },

  quickPicks: { gap: 14, after: 26, glow: { top: 16, bottom: 26 } },
  nearby: { gap: 14, after: 22 },
  operators: { gap: 10, after: 22, shadow: { top: 10, bottom: 20 }, online: 10.5, onlineLine: 16, onlineDot: 6 },

  brands: {
    box: 62,
    radius: 18,
    gap: 20,
    labelGap: 8,
    label: 12,
    labelLine: 18,
    titleAfter: 12,
    after: 26,
  },

  ownListing: {
    radius: 14,
    padding: 12,
    icon: 36,
    title: 12.5,
    titleLine: 19,
    text: 11,
    textLine: 17,
    after: 20,
  },

  feed: {
    /** From the title to the filters. Their own row adds the rest. */
    titleAfter: 8,
    rowGap: 14,
  },

  /** The offline bar over the page. */
  offline: { height: 44, radius: 14, icon: 28, text: 12.5, textLine: 19, after: 10 },

  /** Loading, an error, nothing to show and the end of the feed. */
  state: {
    width: 288,
    art: 208,
    smallArt: 88,
    title: 18,
    titleLine: 28,
    text: 13,
    textLine: 22,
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
    paddingY: 6,
    gap: 8,
    text: 12.5,
    textLine: 19,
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
    text: 12,
    textLine: 18,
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
    title: 18,
    titleLine: 28,
    titleAfter: 16,
    close: 36,
    closeIcon: 16,
    row: { height: 68, radius: 16, paddingX: 12, gap: 12, circle: 44, icon: 20, title: 14, text: 12, line: 20, end: 16 },
    action: { height: 40, paddingX: 16, radius: 12, text: 12.5, textLine: 19 },
    or: { around: 16, gap: 12, text: 12, textLine: 18 },
    tile: { height: 48, paddingX: 14, radius: 12, gap: 8, text: 13, textLine: 20, check: 16 },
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
    /** From one light over the sections' pictures to the next. */
    tilesGlowEveryMs: 30_000,
  },

  /** The next page is asked for with this much left to scroll. */
  loadMoreAt: 500,
} as const
