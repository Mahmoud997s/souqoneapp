import { BUSES } from '../../browse/sections/buses/busesSection'
import { CARS } from '../../browse/sections/cars/carsSection'
import { EQUIPMENT } from '../../browse/sections/equipment/equipmentSection'
import { OPERATORS } from '../../browse/sections/operators/operatorsSection'
import { PARTS } from '../../browse/sections/parts/partsSection'
import { SERVICES } from '../../browse/sections/services/servicesSection'
import type { BrowseId, BrowseSection } from '../../browse/model/section'
import { SEARCH_TEXTS as T } from '../searchTexts'
import { ALL_SECTION } from './allSection'

/** In the order the search offers them. */
export const SEARCH_ORDER = ['all', 'cars', 'parts', 'buses', 'equipment', 'services', 'operators'] as const satisfies readonly BrowseId[]

/** A section as the search shows it: its own page under the search's big line. */
const inSearch = (section: BrowseSection): BrowseSection => ({ ...section, headline: T.headline })

export const SEARCH_SECTIONS: Record<BrowseId, BrowseSection> = {
  all: ALL_SECTION,
  cars: inSearch(CARS),
  parts: inSearch(PARTS),
  buses: inSearch(BUSES),
  equipment: inSearch(EQUIPMENT),
  services: inSearch(SERVICES),
  operators: inSearch(OPERATORS),
}
