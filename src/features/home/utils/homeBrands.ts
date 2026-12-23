import type { CarBrand } from '../../../api/cars'
import { HOME_BRANDS, type HomeBrandLogo } from '../../../constants/homeBrands'

/** A brand the home draws, with what the cars page filters by. */
export interface HomeBrand {
  brand: CarBrand
  logo: HomeBrandLogo
}

/** The home's brands the server knows, in the home's order. */
export function pickHomeBrands(brands: readonly CarBrand[]): HomeBrand[] {
  const bySlug = new Map(brands.map((brand) => [brand.slug, brand]))
  return HOME_BRANDS.flatMap((logo) => {
    const brand = bySlug.get(logo.slug)
    return brand ? [{ brand, logo }] : []
  })
}
