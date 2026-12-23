import type { UnifiedCardItem } from '../types/unified-card.types'
import { fieldsOf, isFields, textField } from './fields'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from './mappers'

/** Where a favorite of each type keeps its listing, and the section's mapper. */
const LISTING_OF: Readonly<Record<string, { field: string; toCard: (row: object) => UnifiedCardItem }>> = {
  LISTING: { field: 'listing', toCard: mapListingToCard },
  BUS_LISTING: { field: 'busListing', toCard: mapBusToCard },
  EQUIPMENT_LISTING: { field: 'equipmentListing', toCard: mapEquipmentToCard },
  OPERATOR_LISTING: { field: 'operatorListing', toCard: mapOperatorToCard },
  SPARE_PART: { field: 'sparePart', toCard: mapPartToCard },
  CAR_SERVICE: { field: 'carService', toCard: mapServiceToCard },
}

/** The card of a favorite. None when its listing was deleted, or its section is not in the app. */
export function favoriteCard(favorite: object): UnifiedCardItem | null {
  const fields = fieldsOf(favorite)
  const section = LISTING_OF[textField(fields.entityType) ?? '']
  if (!section) return null
  const listing = fields[section.field] ?? fields.entity
  return isFields(listing) ? section.toCard({ ...listing, id: listing.id ?? fields.entityId }) : null
}
