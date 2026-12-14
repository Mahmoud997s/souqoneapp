import {
  BAR_TO,
  HEADER_SNAP,
  easeBack,
  easeInOut,
  foldProgress,
  headerProgress,
  motionCeiling,
  settleTarget,
  tabFold,
  tabsOpen,
  tileFold,
  cardOpacity,
} from '../utils/homeHeaderMotion'

describe('smart home header motion (prototype numbers)', () => {
  it('eases start and end and stays in 0..1', () => {
    expect(easeInOut(-1)).toBe(0)
    expect(easeInOut(0.5)).toBeCloseTo(0.5)
    expect(easeInOut(2)).toBe(1)
    expect(easeBack(1)).toBeCloseTo(1)
    expect(easeBack(0.7)).toBeGreaterThan(1) // the small overshoot of the tabs
  })

  it('opens fully at the top and closes by 90', () => {
    expect(headerProgress(0)).toEqual({ title: 0, bar: 0, chat: 0 })
    const closed = headerProgress(BAR_TO)
    expect(closed.title).toBe(1)
    expect(closed.bar).toBe(1)
    expect(closed.chat).toBe(1)
    // The title is gone before the bar arrives, and the chat button waits for the bar.
    const mid = headerProgress(40)
    expect(mid.title).toBeGreaterThan(mid.bar)
    expect(headerProgress(46).chat).toBe(0)
  })

  it('rests open below 40.5 and closed above it, nowhere at the ends', () => {
    expect(settleTarget(0)).toBeNull()
    expect(settleTarget(HEADER_SNAP)).toBeNull()
    expect(settleTarget(200)).toBeNull()
    expect(settleTarget(40)).toBe(0)
    expect(settleTarget(41)).toBe(HEADER_SNAP)
  })

  it('folds the grid only after the header has closed', () => {
    expect(foldProgress(90, 140)).toBe(0)
    expect(foldProgress(90 + 140 * 0.7, 140)).toBe(1)
    expect(foldProgress(120, 0)).toBeCloseTo(0.5) // short grid: 60px at least
    expect(motionCeiling(140)).toBeCloseTo(90 + 98 + 1)
  })

  it('opens the tabs row by half the fold and staggers tiles and tabs', () => {
    expect(tabsOpen(0)).toBe(0)
    expect(tabsOpen(0.5)).toBe(1)
    expect(tileFold(0.3, 0)).toBeGreaterThan(tileFold(0.3, 4))
    expect(tabFold(0.15, 0)).toBe(0)
    // Same as the prototype: the 7th tab reaches 0.96 of its path at the end of the fold.
    expect(tabFold(1, 6)).toBeCloseTo(0.956, 2)
    expect(easeInOut(tabFold(1, 6))).toBeGreaterThan(0.99)
    expect(tabFold(0.5, 0)).toBeGreaterThan(tabFold(0.5, 3))
  })

  it('fades the categories card out across the middle half of the fold, as in the prototype', () => {
    expect(cardOpacity(0)).toBe(1)
    expect(cardOpacity(0.25)).toBe(1)
    expect(cardOpacity(0.5)).toBeCloseTo(1 - (1 - 0.5 ** 3))
    expect(cardOpacity(0.75)).toBe(0)
    expect(cardOpacity(1)).toBe(0)
  })
})
