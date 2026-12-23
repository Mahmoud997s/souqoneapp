import { act, renderHook } from '@testing-library/react-native'
import {
  FEED_SETTLE_MS,
  halfVisibleIndices,
  useSettledFeedImpressions,
  type FeedListMeasure,
} from '../events/useSettledFeedImpressions'

/** Rows 200 tall in a 500 tall window, scrolled to `offset`, with a 100 tall list header. */
function list(offset: number, count = 10): FeedListMeasure {
  return {
    getWindowSize: () => ({ width: 400, height: 500 }),
    getAbsoluteLastScrollOffset: () => offset,
    getFirstItemOffset: () => 100,
    computeVisibleIndices: () => ({ startIndex: 0, endIndex: count - 1 }),
    getLayout: (i: number) => ({ y: i * 200, height: 200 }),
  }
}

describe('halfVisibleIndices', () => {
  it('keeps the rows at least half on screen, as FlashList viewability does', () => {
    // Scrolled 200: content offset 100 after the header, so row 0 shows its lower half (100 of 200).
    expect(halfVisibleIndices(list(200))).toEqual([0, 1, 2])
    // Scrolled 220: row 0 shows 80 of 200 and drops; row 2 shows 180 of 200; row 3 shows 0.
    expect(halfVisibleIndices(list(220))).toEqual([1, 2])
  })

  it('reads nothing before the list has a size', () => {
    expect(halfVisibleIndices({ ...list(0), getWindowSize: () => undefined })).toEqual([])
  })
})

describe('useSettledFeedImpressions', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('reads once, a second after the list rests, and not while it moves', async () => {
    const report = jest.fn()
    let offset = 0
    const getList = () => list(offset)
    const data = ['a', 'b', 'c', 'd', 'e']
    const { result } = await renderHook(() => useSettledFeedImpressions(getList, data, report))

    // First rows: read once the list has been still for a second.
    await act(async () => jest.advanceTimersByTime(FEED_SETTLE_MS))
    expect(report).toHaveBeenCalledTimes(1)
    expect(report).toHaveBeenLastCalledWith(['a', 'b'])

    // A drag starts and the list moves: nothing is read until it rests.
    await act(async () => result.current.onMoveStart())
    offset = 500
    await act(async () => jest.advanceTimersByTime(FEED_SETTLE_MS * 3))
    expect(report).toHaveBeenCalledTimes(1)

    // It rests, then a fling starts before the second is up: still nothing.
    await act(async () => result.current.onRest())
    await act(async () => jest.advanceTimersByTime(FEED_SETTLE_MS / 2))
    await act(async () => result.current.onMoveStart())
    await act(async () => jest.advanceTimersByTime(FEED_SETTLE_MS * 2))
    expect(report).toHaveBeenCalledTimes(1)

    // The fling ends: a second later the rows where it stopped are read.
    await act(async () => result.current.onRest())
    await act(async () => jest.advanceTimersByTime(FEED_SETTLE_MS))
    expect(report).toHaveBeenCalledTimes(2)
    expect(report).toHaveBeenLastCalledWith(['c', 'd', 'e'])
  })
})
