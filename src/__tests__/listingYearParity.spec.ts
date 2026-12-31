/**
 * G2/G6: every section's oldest and newest manufacturing year matches the server create DTOs
 * (#244 c925d342: cars and parts @Min(1900), buses and equipment @Min(1970), max = current year + 1).
 */
import {
  buildListingYears,
  getMaxListingYear,
  MIN_LISTING_YEAR_BY_SECTION,
} from '../utils/listingYear'
import { CAR_FORM } from '../features/listing-form/sections/cars/definition'
import { EQUIPMENT_FORM } from '../features/listing-form/sections/equipment/definition'
import { PART_FORM } from '../features/listing-form/sections/parts/definition'
import { validateStep } from '../features/listing-form/validateStep'
import { EMPTY_PART_FORM } from '../store/partWizardStore'
import contract from '../constants/options/options-contract.json'

describe('listing year range per section (same as the server)', () => {
  it('has the server minimums and max = current year + 1', () => {
    expect(MIN_LISTING_YEAR_BY_SECTION).toEqual({ cars: 1900, buses: 1970, equipment: 1970, parts: 1900 })
    expect(MIN_LISTING_YEAR_BY_SECTION).toBe(contract.minListingYear)
    expect(getMaxListingYear()).toBe(new Date().getFullYear() + 1)
  })

  it('builds the picker list from max down to the section minimum', () => {
    const years = buildListingYears(MIN_LISTING_YEAR_BY_SECTION.buses)
    expect(years[0]).toBe(getMaxListingYear())
    expect(years[years.length - 1]).toBe(1970)
  })

  it('cars: 1900 passes, 1899 is blocked', () => {
    expect(validateStep(CAR_FORM, 3, { year: '1900' }).errors.year).toBeUndefined()
    expect(validateStep(CAR_FORM, 3, { year: '1899' }).errors.year).toBeDefined()
  })

  it('equipment: 1970 passes, 1969 is blocked', () => {
    expect(validateStep(EQUIPMENT_FORM, 3, { dealType: 'SALE', year: '1970' }).errors.year).toBeUndefined()
    expect(validateStep(EQUIPMENT_FORM, 3, { dealType: 'SALE', year: '1969' }).errors.year).toBeDefined()
  })

  it('parts: compatible years must be inside 1900..current year + 1', () => {
    const errorsOf = (yearFrom: number, yearTo: number) =>
      validateStep(PART_FORM, 4, { ...EMPTY_PART_FORM, yearFrom: String(yearFrom), yearTo: String(yearTo) }).errors
    expect(errorsOf(1900, 2000)).toEqual({})
    expect(errorsOf(1899, 2000).yearFrom).toBeDefined()
    expect(errorsOf(2000, getMaxListingYear() + 1).yearTo).toBeDefined()
    expect(errorsOf(2010, 2000).yearTo).toBe('سنة النهاية ما تسبق سنة البداية')
  })
})
