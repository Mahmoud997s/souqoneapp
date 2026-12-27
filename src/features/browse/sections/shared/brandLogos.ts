import { getBrandLogo } from '../../../../constants/brandLogos'
import { HOME_BRANDS } from '../../../../constants/homeBrands'
import type { OptionPicture } from '../../model/section'

/** Most logo files keep a clear margin round the logo, so they are drawn larger than it. */
const LOGO = { width: 46, height: 34 }
const LOGO_SIZES = new Map(HOME_BRANDS.map((logo) => [logo.slug, logo]))
const MARGIN_SIZES: Record<string, { width: number; height: number }> = { mg: { width: 52, height: 38 } }

/** A brand's logo at the size its box shows it, or nothing when the app has none. */
export function logoOf(slug: string): OptionPicture | undefined {
  const drawn = LOGO_SIZES.get(slug)
  if (drawn) return drawn
  const image = getBrandLogo(slug)
  return image === null ? undefined : { ...(MARGIN_SIZES[slug] ?? LOGO), image }
}
