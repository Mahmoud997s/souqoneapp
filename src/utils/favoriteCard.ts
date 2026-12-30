import type { UnifiedCardItem } from '../types/unified-card.types'
import type { FavoritesTabId } from './favoritesCategoryTabs'
import { fieldsOf, isFields, textField } from './fields'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from './mappers'

interface FavoriteSection {
  field: string
  toCard: (row: object) => UnifiedCardItem
  /** The page's tab that holds this type. The operators stand with the equipment. */
  tab: Exclude<FavoritesTabId, 'all'>
}

/** Where a favorite of each type keeps its listing, the section's mapper, and its tab. */
const LISTING_OF: Readonly<Record<string, FavoriteSection>> = {
  LISTING: { field: 'listing', toCard: mapListingToCard, tab: 'cars' },
  BUS_LISTING: { field: 'busListing', toCard: mapBusToCard, tab: 'buses' },
  EQUIPMENT_LISTING: { field: 'equipmentListing', toCard: mapEquipmentToCard, tab: 'equipment' },
  OPERATOR_LISTING: { field: 'operatorListing', toCard: mapOperatorToCard, tab: 'equipment' },
  SPARE_PART: { field: 'sparePart', toCard: mapPartToCard, tab: 'parts' },
  CAR_SERVICE: { field: 'carService', toCard: mapServiceToCard, tab: 'services' },
}

/** The favorite types a tab asks the server for: the sections the app shows, as one comma list. */
export function favoriteTypesOf(tab: FavoritesTabId): string {
  return Object.keys(LISTING_OF)
    .filter((type) => tab === 'all' || LISTING_OF[type].tab === tab)
    .join(',')
}

/** The card of a favorite. None when its listing was deleted, or its section is not in the app. */
export function favoriteCard(favorite: object): UnifiedCardItem | null {
  const fields = fieldsOf(favorite)
  const section = LISTING_OF[textField(fields.entityType) ?? '']
  if (!section) return null
  const listing = fields[section.field] ?? fields.entity
  return isFields(listing) ? section.toCard({ ...listing, id: listing.id ?? fields.entityId }) : null
}
