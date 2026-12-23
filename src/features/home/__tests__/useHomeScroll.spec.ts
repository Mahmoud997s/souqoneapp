import { areFiltersPast, firstAdOffset, isNearGap } from '../hooks/useHomeScroll'

describe('where the home is in its scroll', () => {
  it('asks for the pages let go at the top from two screens below them', () => {
    expect(isNearGap(3000 + 2 * 800, 800, 3000)).toBe(true)
    expect(isNearGap(3001 + 2 * 800, 800, 3000)).toBe(false)
  })

  it('keeps the filters in the bar when the page starts from the first ad', () => {
    expect(areFiltersPast(firstAdOffset(2000), 2000)).toBe(true)
  })
})
