import { BROWSE } from '../browseTokens'

const { few: FEW, many: MANY, leastGap: LEAST } = BROWSE.circles
const FEW_ARE = 4

/** How large the circles are drawn, and how far apart, so that all of them stand on a screen this wide. */
export function circleFit(count: number, screenWidth: number): typeof FEW {
  const { size, gap: drawnGap, icon } = count > FEW_ARE ? MANY : FEW
  const row = screenWidth - 2 * BROWSE.side
  const gap = Math.min(drawnGap, (row - count * size) / (count - 1))
  if (gap >= LEAST) return { size, gap, icon }
  return { size: Math.floor((row - (count - 1) * LEAST) / count), gap: LEAST, icon }
}
