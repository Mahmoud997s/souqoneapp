/** The home's sizes, in points (his drawing, Dec 22, on a screen 430 wide). */
export const HOME = {
  /** From the screen's edge to everything on the page. */
  side: 16,

  header: {
    top: 6,
    bottom: 10,
    gap: 12,
    logo: 48,
    nameGap: 10,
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
    title: 18,
    titleLine: 28,
    text: 12.5,
    textLine: 20,
    action: 40,
    dot: 6,
    dotShown: 20,
    dotsTop: 10,
    after: 20,
  },

  grid: {
    after: 24,
    large: { height: 90, radius: 20, gap: 10, label: 15, labelLine: 22 },
    small: { height: 70, radius: 16, gap: 8, label: 12.5, labelLine: 19 },
    rowGap: 14,
    labelTop: 7,
  },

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
    /** The filters stick once their own row's end is this close to the top. */
    filtersAt: 64,
    /** Between the bar and the first ad when the page starts from it. */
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

  /** The next page is asked for with this much left to scroll. */
  loadMoreAt: 500,
} as const
