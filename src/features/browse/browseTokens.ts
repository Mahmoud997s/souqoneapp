import { InputTypography, Typography } from '../../constants/typography'

/**
 * The browse pages' sizes, in points, drawn on a screen 430 wide. The app's lines are taller than the drawing's, so
 * that no letter is cut, and the gaps beside them are smaller by as much: everything stands where it was drawn.
 */
export const BROWSE = {
  /** From the screen's edge to everything on the page. */
  side: 16,
  /** The page's first lines: the way back, the section's name and its headline. */
  top: {
    bar: 60,
    back: 44,
    backIcon: 26,
    title: Typography.large.heavy,
    headline: Typography.headline.heavy,
    searchTop: 9,
    searchAfter: 10,
  },
  search: {
    box: { height: 52, radius: 16, icon: 22, text: InputTypography.lead.regular },
    /** Over a list in a sheet. */
    list: { height: 48, radius: 24, icon: 20, text: InputTypography.lead.regular },
    /** In the pinned header. */
    pill: { height: 40, radius: 20, icon: 18, text: InputTypography.body.regular },
    clear: 44,
    button: 48,
    buttonIcon: 22,
    badge: 20,
    badgeText: Typography.micro.heavy,
  },
  /**
   * The header that stands over the page once the search has scrolled away, and the filters under it. Both are smaller
   * than they were drawn: on a phone the drawn ones took too much of the page. The `strip` the filters scroll in is as
   * tall as a finger, a point more than the bar it stands on.
   */
  pinned: { height: 56, top: 4, gap: 8, rise: 10, button: 40, icon: 20 },
  quick: { height: 43, strip: 44, pill: 29, side: 14, gap: 8, text: Typography.small.bold, slideMs: 320, fadeMs: 250 },
  /** What is smaller than a finger answers this far round itself. */
  touch: { quick: { top: 8, bottom: 9 }, pinned: 4 },
  circles: {
    top: 6,
    after: 15,
    /** Up to four of them, and more. */
    few: { size: 74, gap: 24, icon: 30 },
    many: { size: 66, gap: 14, icon: 27 },
    /** On a narrow phone the circles stand closer, down to this, and then get smaller. */
    leastGap: 6,
    /** On a circle that leads to another section. */
    badge: { size: 18, icon: 10 },
    edge: 1.5,
    labelGap: 6,
    label: Typography.small.bold,
  },
  visual: {
    after: 12,
    headAfter: 10,
    tab: Typography.title.heavy,
    tabGap: 16,
    tabLine: 3,
    all: Typography.label.bold,
    label: Typography.tiny.bold,
    logo: { width: 72, box: 64, radius: 18, gap: 12, labelGap: 5, icon: 24, ownIcon: 28 },
    name: { height: 40, radius: 14, side: 16, gap: 8, text: Typography.label.bold },
    photo: { width: 82, height: 98, gap: 8, top: 6, image: { width: 74, height: 49 }, labelTop: 67 },
  },
  results: { row: 36, after: 10, count: Typography.title.heavy, sort: Typography.label.bold, chip: 32, chipGap: 8, chipsTop: 6 },
  /** What tells a reader who stays at the top that there is more below: the page rises a little, then an arrow moves. */
  hint: {
    /** The page has come to rest and its first ads are read. */
    afterMs: 1200,
    rise: 28,
    riseMs: 420,
    fallMs: 560,
    /** How long the arrow and its words stand there. */
    stayMs: 5000,
    fadeMs: 250,
    step: 5,
    stepMs: 520,
    /** A page with less than this under the screen needs no telling. */
    least: 200,
    height: 52,
    side: 18,
    icon: 18,
    text: Typography.label.bold,
  },
  /** The page asks for more ads this far from its end. */
  loadMoreAt: 500,
  /** Tall enough to keep the page scrolled when there are no ads. */
  emptyHeight: 420,
  emptySectionHeight: 600,
  banner: {
    top: 10,
    height: 184,
    card: 156,
    radius: 22,
    scene: { width: 457, height: 196 },
    rise: 52,
    side: 18,
    title: Typography.large.heavy,
    text: Typography.label.regular,
    action: 36,
    actionTop: 18,
    actionText: Typography.label.heavy,
  },
  sheet: {
    row: 52,
    switchRow: 56,
    switch: { width: 48, height: 28, thumb: 20 },
    option: 48,
    chip: 36,
    title: Typography.body.heavy,
    value: Typography.label.bold,
    note: Typography.small.regular,
  },
}
