import { priceRangeLabel, priceRanges, rangeLabel, yearRangeLabel, yearRanges } from '../model/ranges'

it('the prices of a sale, from the first range to the last, with no price in two of them or in none', () => {
  const ranges = priceRanges([1000, 3000, 6000])
  expect(ranges).toEqual([[null, 999.999], [1000, 3000], [3000, 6000], [6000, null]])
  expect(ranges.map(priceRangeLabel)).toEqual(['أقل من 1,000 ر.ع', '1,000 إلى 3,000 ر.ع', '3,000 إلى 6,000 ر.ع', 'أكثر من 6,000 ر.ع'])
})

it('the years a buyer thinks in move with the calendar', () => {
  expect(yearRanges(2026).map(yearRangeLabel)).toEqual(['2024 وأحدث', '2021 إلى 2023', '2017 إلى 2020', 'أقدم من 2017'])
  expect(yearRanges(2027)[0]).toEqual([2025, null])
})

it.each([
  [[null, 5000], 'price', 'حتى 5,000 ر.ع'],
  [[1000, null], 'price', 'من 1,000 ر.ع'],
  [[2018, 2022], 'year', '2018 إلى 2022'],
  [[null, 120_000], 'mileage', 'حتى 120,000 كم'],
  [[null, 19.999], 'price', 'أقل من 20 ر.ع'],
  [[null, null], 'price', ''],
] as const)('says %j of %s as «%s»', (range, measure, said) => {
  expect(rangeLabel(range, measure)).toBe(said)
})
