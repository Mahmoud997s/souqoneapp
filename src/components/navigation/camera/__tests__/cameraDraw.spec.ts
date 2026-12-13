// The app-wide Reanimated mock stubs Easing; the timing here needs the real curve.
jest.mock('react-native-reanimated', () => ({
  Easing: jest.requireActual('react-native-reanimated').Easing,
}))

import {
  CAMERA_STROKES,
  DASH_START_RATIO,
  drawingOpacity,
  pictureOpacity,
  ramp,
  strokeDashoffset,
} from '../cameraDraw'

/** Length of an SVG path made of M, L, Q and a near-full circle arc (A), measured by sampling. */
function measure(d: string): number {
  const tokens = d.match(/[MLQA]|-?\d+(\.\d+)?/g) ?? []
  let i = 0
  let x = 0
  let y = 0
  let total = 0
  const num = () => Number(tokens[i++])
  while (i < tokens.length) {
    const cmd = tokens[i++]
    if (cmd === 'M') {
      x = num()
      y = num()
    } else if (cmd === 'L') {
      const nx = num()
      const ny = num()
      total += Math.hypot(nx - x, ny - y)
      x = nx
      y = ny
    } else if (cmd === 'Q') {
      const cx = num()
      const cy = num()
      const nx = num()
      const ny = num()
      let px = x
      let py = y
      for (let k = 1; k <= 2000; k++) {
        const t = k / 2000
        const qx = (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * nx
        const qy = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ny
        total += Math.hypot(qx - px, qy - py)
        px = qx
        py = qy
      }
      x = nx
      y = ny
    } else if (cmd === 'A') {
      const r = num()
      i += 4 // ry, rotation, large-arc, sweep
      x = num()
      y = num()
      total += 2 * Math.PI * r // the lenses are drawn as whole circles
    }
  }
  return total
}

describe('camera draw-in (prototype Dec 12, plan 6.5)', () => {
  it('keeps each stroke length true to its path data', () => {
    for (const stroke of CAMERA_STROKES) {
      expect(Math.abs(measure(stroke.d) - stroke.length)).toBeLessThan(1)
    }
  })

  it('draws the strokes in the prototype order and timing', () => {
    expect(CAMERA_STROKES.map((s) => [s.key, s.from, s.to])).toEqual([
      ['body', 0, 0.14],
      ['bump', 0.08, 0.14],
      ['lens1', 0.1, 0.18],
      ['lens2', 0.14, 0.21],
      ['plusv', 0.19, 0.23],
      ['plush', 0.21, 0.25],
    ])
  })

  it('starts with every stroke hidden and finishes with every stroke drawn', () => {
    for (const s of CAMERA_STROKES) {
      expect(strokeDashoffset(0, s.length, s.from, s.to)).toBeCloseTo(DASH_START_RATIO * s.length)
      expect(strokeDashoffset(0.25, s.length, s.from, s.to)).toBe(0)
    }
  })

  it('eases each step in and out like CSS ease-in-out', () => {
    expect(ramp(0.5, 0, 1)).toBeCloseTo(0.5, 5)
    expect(ramp(0.25, 0, 1)).toBeLessThan(0.25)
    expect(ramp(0.75, 0, 1)).toBeGreaterThan(0.75)
  })

  it('hands the drawing over to the picture, then back for the next round', () => {
    expect(drawingOpacity(0)).toBe(1)
    expect(pictureOpacity(0)).toBe(0)
    expect(drawingOpacity(0.27)).toBe(1)
    expect(drawingOpacity(0.33)).toBe(0)
    expect(pictureOpacity(0.33)).toBe(1)
    expect(drawingOpacity(0.5)).toBe(0)
    expect(pictureOpacity(0.5)).toBe(1)
    expect(pictureOpacity(0.92)).toBe(1)
    expect(pictureOpacity(0.97)).toBe(0)
    expect(drawingOpacity(0.97)).toBe(0)
    expect(drawingOpacity(1)).toBe(1)
    expect(pictureOpacity(1)).toBe(0)
  })
})
