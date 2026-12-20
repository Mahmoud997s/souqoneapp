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
