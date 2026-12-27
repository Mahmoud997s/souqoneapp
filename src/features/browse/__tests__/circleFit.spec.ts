import { BROWSE } from '../browseTokens'
import { circleFit } from '../model/circleFit'

const { size: FULL, gap: WIDE, leastGap: LEAST } = BROWSE.circles
const rowOf = (count: number, { size, gap }: { size: number; gap: number }) => count * size + (count - 1) * gap

it.each([
  ['four circles on a large phone', 4, 430],
  ['four on a small one', 4, 360],
  ['four on the smallest', 4, 320],
  ['seven, as the operators have', 7, 390],
])('%s stand on one row', (_case, count, width) => {
  const fit = circleFit(count, width)
  expect(rowOf(count, fit)).toBeLessThanOrEqual(width - 2 * BROWSE.side)
  expect(fit.gap).toBeGreaterThanOrEqual(LEAST)
  expect(fit.size).toBeLessThanOrEqual(FULL)
})

it('the circles are as drawn wherever they fit, and stand closer before they shrink', () => {
  expect(circleFit(4, 430)).toEqual({ size: FULL, gap: WIDE })
  const small = circleFit(4, 360)
  expect(small.size).toBe(FULL)
  expect(small.gap).toBeLessThan(WIDE)
})
