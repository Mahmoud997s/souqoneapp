import { ENTER_STAGGER_CARDS, ENTER_STAGGER_MS, createEnterTracker } from '../homeEnterTracker'

describe('homeEnterTracker (plan 6.6 card entering)', () => {
  it('staggers one burst 45 ms apart and caps the delay at the 7th card', () => {
    const tracker = createEnterTracker(() => 1000)
    const delays = Array.from({ length: 10 }, (_, i) => tracker.claim(`c${i}`))
    expect(delays.slice(0, ENTER_STAGGER_CARDS)).toEqual([0, 45, 90, 135, 180, 225, 270])
    expect(delays.slice(ENTER_STAGGER_CARDS)).toEqual([270, 270, 270])
    expect(ENTER_STAGGER_MS).toBe(45)
  })

  it('lets each card enter once per round', () => {
    const tracker = createEnterTracker(() => 0)
    expect(tracker.claim('a')).toBe(0)
    expect(tracker.has('a')).toBe(true)
    expect(tracker.claim('a')).toBeNull()
  })

  it('starts a new burst after a pause, so cards scrolled in later do not wait', () => {
    let t = 0
    const tracker = createEnterTracker(() => t)
    tracker.claim('a')
    tracker.claim('b')
    t = 5000
    expect(tracker.claim('c')).toBe(0)
  })

  it('a new round lets every card enter again', () => {
    const tracker = createEnterTracker(() => 0)
    tracker.claim('a')
    tracker.claim('b')
    tracker.reset()
    expect(tracker.has('a')).toBe(false)
    expect(tracker.claim('b')).toBe(0)
  })
})
