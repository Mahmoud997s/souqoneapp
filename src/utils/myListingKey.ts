import type { MyListingItem } from '../types/my-listings.types'

/** Tells the owner's listings apart: two sections can use the same id. */
export const myListingKey = ({ entityType, id }: MyListingItem): string => `${entityType}-${id}`
