/**
 * G2/G6: every section's oldest and newest manufacturing year matches the server create DTOs
 * (#244 c925d342: cars and parts @Min(1900), buses and equipment @Min(1970), max = current year + 1).
 */
import {
  buildListingYears,
  getMaxListingYear,
  isListingYearInRange,
  MIN_LISTING_YEAR_BY_SECTION,
} from '../utils/listingYear'
import { CAR_FORM } from '../features/listing-form/sections/cars/definition'
import { validateStep } from '../features/listing-form/validateStep'
import { EQUIPMENT_FORM } from '../features/listing-form/sections/equipment/definition'
import { validateStep as validatePartStep } from '../hooks/usePartValidation'
import { usePartWizardStore } from '../store/partWizardStore'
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

  it('isListingYearInRange checks both ends and whole numbers', () => {
    expect(isListingYearInRange(1970, 1970)).toBe(true)
    expect(isListingYearInRange(1969, 1970)).toBe(false)
    expect(isListingYearInRange(getMaxListingYear(), 1970)).toBe(true)
    expect(isListingYearInRange(getMaxListingYear() + 1, 1970)).toBe(false)
    expect(isListingYearInRange(2000.5, 1970)).toBe(false)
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
    const base = usePartWizardStore.getState().formData
    expect(validatePartStep(4, { ...base, yearFrom: 1900, yearTo: 2000 }).isValid).toBe(true)
    expect(validatePartStep(4, { ...base, yearFrom: 1899, yearTo: 2000 }).errors.yearFrom).toBeDefined()
    expect(validatePartStep(4, { ...base, yearFrom: 2000, yearTo: getMaxListingYear() + 1 }).errors.yearTo).toBeDefined()
    expect(validatePartStep(4, { ...base, yearFrom: 2010, yearTo: 2000 }).errors.yearTo).toBe('سنة النهاية أكبر من سنة البداية')
  })
})
