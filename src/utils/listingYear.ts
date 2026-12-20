/**
 * Oldest manufacturing year each section accepts, the same as the server create DTOs
 * (souqOneOm #244: cars and parts @Min(1900), buses and equipment @Min(1970)).
 * The newest year is always the current year + 1 (server IsListingYear).
 */
export const MIN_LISTING_YEAR_BY_SECTION = {
  cars: 1900,
  buses: 1970,
  equipment: 1970,
  parts: 1900,
} as const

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
