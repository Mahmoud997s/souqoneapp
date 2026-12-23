import { OPERATOR_AVAILABLE_SUB_FILTER, OPERATOR_UNAVAILABLE_SUB_FILTER } from '../constants/operators'
import type { MyListingEntityType, MyListingItem } from '../types/my-listings.types'
import { readObjectField } from './readObjectField'

/** The field each section's own sub-filters are about. A bus is never matched by another section's field. */
const SECTION_FIELD: Partial<Record<MyListingEntityType, string>> = {
  bus: 'busType',
  equipment: 'equipmentType',
  part: 'partCategory',
  service: 'serviceType',
}

const fieldIs = (item: MyListingItem, field: string, code: string): boolean => {
  const value = readObjectField(item.raw, field)
  return typeof value === 'string' && value.toUpperCase() === code
}

/** Whether a listing stays on my listings under a sub-filter: a status, a deal, or the section's own field. */
export function matchesMyListingsFilter(item: MyListingItem, subFilter: string): boolean {
  if (!subFilter || subFilter === 'all' || subFilter.startsWith('all_')) return true
  switch (subFilter) {
    case 'ACTIVE':
      return item.normalizedStatus === 'active'
    case 'DRAFT':
      return item.normalizedStatus === 'draft'
    case 'EXPIRED':
      return item.normalizedStatus === 'expired'
    case 'ARCHIVED':
      return item.rawStatus === 'ARCHIVED'
    case OPERATOR_AVAILABLE_SUB_FILTER:
      return item.entityType === 'operator' && item.mapped?.isAvailableForWork === true
    case OPERATOR_UNAVAILABLE_SUB_FILTER:
      return item.entityType === 'operator' && item.mapped?.isAvailableForWork === false
    case 'SALE_WITH_CONTRACT':
      return item.entityType === 'bus' && fieldIs(item, 'dealType', 'SALE') && readObjectField(item.raw, 'hasContract') === true
  }
  const sectionField = SECTION_FIELD[item.entityType]
  return (
    fieldIs(item, 'dealType', subFilter) ||
    (sectionField !== undefined && fieldIs(item, sectionField, subFilter)) ||
    fieldIs(item, 'condition', subFilter)
  )
}
