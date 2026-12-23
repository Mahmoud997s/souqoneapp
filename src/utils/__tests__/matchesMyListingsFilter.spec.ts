import { myListing } from '../../__tests__/helpers/myListings'
import type { MyListingItem } from '../../types/my-listings.types'
import { matchesMyListingsFilter } from '../matchesMyListingsFilter'

const CASES: [string, MyListingItem, string[], string[]][] = [
  ['an active car', myListing('cars', { condition: 'USED' }), ['all', 'ACTIVE', 'SALE', 'USED'], ['DRAFT', 'ARCHIVED', 'RENTAL', 'NEW']],
  ['a draft', myListing('cars', { status: 'DRAFT' }), ['DRAFT'], ['ACTIVE', 'ARCHIVED']],
  ['an archived bus', myListing('buses', { status: 'ARCHIVED' }), ['ARCHIVED'], ['ACTIVE', 'DRAFT']],
  ['a rented bus', myListing('buses', { status: 'RENTED', dealType: 'RENTAL' }), ['RENTAL'], ['ACTIVE', 'ARCHIVED']],
  ['a bus with a contract', myListing('buses', { hasContract: true, busType: 'COASTER' }), ['SALE_WITH_CONTRACT', 'COASTER'], ['RENTAL']],
  ['a bus without a contract', myListing('buses', { hasContract: false }), ['SALE'], ['SALE_WITH_CONTRACT']],
  ['equipment', myListing('equipment', { equipmentType: 'EXCAVATOR' }), ['EXCAVATOR', 'all_equipment'], ['CRANE']],
  ['a part', myListing('parts', { partCategory: 'ENGINE' }), ['ENGINE'], ['BRAKES']],
  ['a service', myListing('services', { serviceType: 'TOWING' }), ['TOWING'], ['MAINTENANCE']],
  ['a car, by the field of another section', myListing('cars', { busType: 'COASTER' }), [], ['COASTER']],
  ['an operator taking work', myListing('operators', { isAvailableForWork: true }), ['AVAILABLE_FOR_WORK'], ['UNAVAILABLE_FOR_WORK']],
  ['an operator not taking work', myListing('operators', { isAvailableForWork: false }), ['UNAVAILABLE_FOR_WORK'], ['AVAILABLE_FOR_WORK']],
]

describe('matchesMyListingsFilter', () => {
  it.each(CASES)('%s', (_case, item, shows, hides) => {
    expect([...shows, ...hides].filter((filter) => matchesMyListingsFilter(item, filter))).toEqual(shows)
  })
})
