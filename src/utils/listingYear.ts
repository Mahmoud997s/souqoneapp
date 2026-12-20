import contract from '../constants/options/options-contract.json'

/**
 * Oldest manufacturing year each section accepts, read from the server's options contract
 * (minListingYear). The newest year is always the current year + 1 (server IsListingYear).
 */
export type ListingYearSection = keyof typeof contract.minListingYear

export const MIN_LISTING_YEAR_BY_SECTION: Readonly<Record<ListingYearSection, number>> = contract.minListingYear

export function getMaxListingYear(): number {
  return new Date().getFullYear() + 1
}

export function buildListingYears(minYear: number, maxYear = getMaxListingYear()): number[] {
  const years: number[] = []
  for (let year = maxYear; year >= minYear; year -= 1) {
    years.push(year)
  }
  return years
}

/** True when the year is a whole number inside the section's range. */
export function isListingYearInRange(year: number, minYear: number): boolean {
  return Number.isInteger(year) && year >= minYear && year <= getMaxListingYear()
}
