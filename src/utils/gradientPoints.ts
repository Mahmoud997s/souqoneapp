/**
 * The CSS angle's gradient line for a box, as LinearGradient start and end
 * points: the same corners the browser paints, whatever the box's shape.
 */
export function gradientPoints(angleDeg: number, width: number, height: number) {
  const a = (angleDeg * Math.PI) / 180
  const dx = Math.sin(a)
  const dy = -Math.cos(a)
  const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
  const hx = width > 0 ? (dx * half) / width : 0
  const hy = height > 0 ? (dy * half) / height : 0
  return { start: { x: 0.5 - hx, y: 0.5 - hy }, end: { x: 0.5 + hx, y: 0.5 + hy } }
}
