import { Spacing } from '../constants/spacing'

export const WIZARD_GLASS_HEADER_HEIGHT = 52

/**
 * Shared top content offset so wizard steppers/content clear the absolute GlassNavBar.
 */
export function getWizardContentPaddingTop(topInset: number): number {
  return topInset + WIZARD_GLASS_HEADER_HEIGHT + Spacing.space3
}

/**
 * Wraps a numeric value + Latin unit (e.g. "2.0 CC") in LRI/PDI so RTL doesn't flip it to "CC 2.0".
 */
export function formatRtlUnit(value: string | number, unit: string): string {
  return `\u2066${String(value).trim()} ${unit}\u2069`
}
