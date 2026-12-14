import { Colors } from '../../src/constants/colors'

export const Gradients = {
  // Primary (Solid Flat Turquoise #009CB5)
  primary: [Colors.primary, Colors.primary] as const,

  // WhatsApp
  whatsapp: ['#25D366', '#25D366'] as const,

  // Design System additions (Solid Flat Colors)
  hero: ['#192435', '#192435', '#192435'] as const, // الكحلي: لخلفية البانر الداكن (3 stops matching locations [0, 0.6, 1])
  button: [Colors.primaryStrong, Colors.primaryStrong] as const, // الفيروزي الغامق للأزرار ذات النص الأبيض (WCAG AA)
  driver: [Colors.primary, Colors.primary] as const,
  employer: ['#192435', '#192435'] as const,
} as const

/**
 * The brand fill of the smart home (prototype approved Dec 14: --hc-bar-fill,
 * --hc-marble-fill, --hc-bar-waves). One source for every surface drawn in it:
 * the header, the categories icon squares and browse bar, and the bottom bar's
 * selected pill, add circle and folded circle.
 */
export const BrandFillTokens = {
  /** CSS gradient angle: 0 points up, 90 points right. */
  angleDeg: 100,
  locations: [0, 0.16, 0.32, 0.58, 0.82, 1] as const,
  /** The browse button's own colours, full strength. */
  bar: ['#2AC9CC', '#12ADB1', '#039BA1', '#028086', '#02858B', '#029197'] as const,
  /** The two waves, drawn in a 1414 x 178 box (the browse bar's proportions). */
  waves: {
    viewBox: '0 0 1414 178',
    leftPath: 'M0 0H380C300 62 205 138 62 178H0Z',
    leftColors: ['#2AC9CC', '#16B2B6'] as const,
    leftOpacity: 0.6,
    strokePath: 'M430 0C342 70 252 138 132 178',
    strokeColor: '#FFFFFF',
    strokeOpacity: 0.16,
    strokeWidth: 3,
    rightPath: 'M1414 36C1330 92 1236 150 1106 178H1414Z',
    rightColors: ['#10B6B8', '#1BC6C6', '#50F0EB'] as const,
    rightOffsets: [0, 0.55, 1] as const,
  },
  /**
   * The marble glass of the bottom bar's pieces (selected tab, add circle, folded circle):
   * the bar's stops with the middle calmed one to two shades, drawn with the waves at
   * `opacity`, and the glass sheen over them at `sheenOpacity` (prototype `.sq-marble`).
   */
  marble: {
    colors: ['#2AC9CC', '#12ADB1', '#0AA2A8', '#088D93', '#079298', '#029197'] as const,
    opacity: 0.88,
    sheenOpacity: 0.4,
    sheenColor: '#FFFFFF',
    /** Top light, top to bottom: [offset, opacity]. */
    sheenTop: [[0, 0.5], [0.45, 0.12], [0.62, 0]] as const,
    /** Two soft glows, in fractions of the box: centre, radii, opacity, and where they fade out. */
    sheenGlows: [
      { cx: 0.22, cy: 0.88, rx: 1.2, ry: 0.7, opacity: 0.24, end: 0.6 },
      { cx: 0.85, cy: 0.3, rx: 0.6, ry: 0.45, opacity: 0.14, end: 0.7 },
    ] as const,
  },
  /** Thin white edge under the header. */
  edgeColor: 'rgba(255, 255, 255, 0.55)',
  /** Rims for the small pieces drawn in the fill: a thin glass edge, or the browse bar's white rim. */
  edges: {
    glass: {
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.55)',
      inner: 'inset 0px 1px 1px rgba(255, 255, 255, 0.6), inset 0px -1px 2px rgba(0, 90, 95, 0.25)',
      outer: '0px 2px 5px rgba(10, 131, 137, 0.22)',
    },
    rim: {
      borderWidth: 1.5,
      borderColor: '#FFFFFF',
      inner: 'inset 0px 1px 0px rgba(255, 255, 255, 0.35)',
      outer: '0px 3px 8px rgba(10, 110, 115, 0.18)',
    },
  },
} as const

export type BrandFillEdge = keyof typeof BrandFillTokens.edges

