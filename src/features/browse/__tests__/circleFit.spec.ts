import { BROWSE } from '../browseTokens'
import { circleFit } from '../model/circleFit'

const { few: FEW, many: MANY, leastGap: LEAST } = BROWSE.circles
const rowOf = (count: number, { size, gap }: { size: number; gap: number }) => count * size + (count - 1) * gap

it.each([
  ['four circles on a large phone', 4, 430],
  ['four on a small one', 4, 360],
  ['four on the smallest', 4, 320],
  ['five, as the equipment has', 5, 390],
  ['five on the smallest', 5, 320],
  ['seven, as the operators have', 7, 390],
])('%s stand on one row', (_case, count, width) => {
  const fit = circleFit(count, width)
  expect(rowOf(count, fit)).toBeLessThanOrEqual(width - 2 * BROWSE.side)
  expect(fit.gap).toBeGreaterThanOrEqual(LEAST)
})

it.each([
  ['four of them', 4, 430, FEW],
  ['one more', 5, 430, MANY],
])('%s are as drawn where they fit', (_case, count, width, drawn) => {
  expect(circleFit(count, width)).toEqual(drawn)
})

it('on a narrow phone they stand closer before they shrink', () => {
  const small = circleFit(4, 360)
  expect(small.size).toBe(FEW.size)
  expect(small.gap).toBeLessThan(FEW.gap)
  expect(circleFit(5, 320).size).toBeLessThan(MANY.size)
})
