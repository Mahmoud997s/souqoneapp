import { getMaxListingYear } from '../../../../utils/listingYear'
import { priceRanges } from '../../model/ranges'
import type { PriceScale, SliderScale } from '../../model/section'

export const YEARS: SliderScale = { min: 1990, max: getMaxListingYear(), step: 1 }
/** The rent of a bus or a machine, by the day. */
export const HEAVY_RENTS: PriceScale = { ranges: priceRanges([50, 100, 500]), max: 1500, step: 10 }
