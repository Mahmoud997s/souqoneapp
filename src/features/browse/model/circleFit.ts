import { BROWSE } from '../browseTokens'

const { size: SIZE, gap: GAP, leastGap: LEAST } = BROWSE.circles

/** How large the circles are drawn, and how far apart, so that all of them stand on a screen this wide. */
export function circleFit(count: number, screenWidth: number): { size: number; gap: number } {
  const row = screenWidth - 2 * BROWSE.side
  const gap = Math.min(GAP, (row - count * SIZE) / (count - 1))
  if (gap >= LEAST) return { size: SIZE, gap }
  return { size: Math.floor((row - (count - 1) * LEAST) / count), gap: LEAST }
}
