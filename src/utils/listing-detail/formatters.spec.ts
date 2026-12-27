import {
  formatNumberWestern,
  formatMileage,
  formatMemberSince,
  parseDecimal,
} from './formatters'
import { formatPriceAmount } from '../numberFormat'

describe('formatters', () => {
  describe('formatNumberWestern', () => {
    it('returns "0" for null, undefined, or NaN', () => {
      expect(formatNumberWestern(null)).toBe('0')
      expect(formatNumberWestern(undefined)).toBe('0')
      expect(formatNumberWestern(NaN)).toBe('0')
    })

    it('formats numbers with commas in en-US format', () => {
      expect(formatNumberWestern(0)).toBe('0')
      expect(formatNumberWestern(500)).toBe('500')
      expect(formatNumberWestern(5000)).toBe('5,000')
      expect(formatNumberWestern(150000)).toBe('150,000')
      expect(formatNumberWestern(5000.5)).toBe('5,000.5')
    })
  })

  describe('formatPriceAmount (the one price function detail pages use)', () => {
    it('formats prices with default currency "ر.ع"', () => {
      expect(formatPriceAmount(0)).toBe('0 ر.ع')
      expect(formatPriceAmount(5000)).toBe('5,000 ر.ع')
      expect(formatPriceAmount(150000)).toBe('150,000 ر.ع')
      expect(formatPriceAmount(5000.5)).toBe('5,000.5 ر.ع')
      expect(formatPriceAmount(null)).toBe('0 ر.ع')
      expect(formatPriceAmount(undefined)).toBe('0 ر.ع')
    })

    it('supports custom currency', () => {
      expect(formatPriceAmount(100, '$')).toBe('100 $')
    })
  })

  describe('formatMileage', () => {
    it('returns empty string for null, undefined, or NaN', () => {
      expect(formatMileage(null)).toBe('')
      expect(formatMileage(undefined)).toBe('')
      expect(formatMileage(NaN)).toBe('')
    })

    it('formats valid mileage with "كم"', () => {
      expect(formatMileage(0)).toBe('0 كم')
      expect(formatMileage(50000)).toBe('50,000 كم')
      expect(formatMileage(125000)).toBe('125,000 كم')
    })
  })

  describe('formatMemberSince', () => {
    it('returns default fallback for invalid dates', () => {
      expect(formatMemberSince('not-a-date')).toBe('عضو في سوق ون')
    })

    it('formats valid ISO dates into Arabic month and year', () => {
      expect(formatMemberSince('2023-01-15T10:00:00.000Z')).toBe('عضو منذ يناير 2023')
      expect(formatMemberSince('2025-09-01T00:00:00.000Z')).toBe('عضو منذ سبتمبر 2025')
      expect(formatMemberSince('2022-12-31T23:59:59.000Z')).toBe('عضو منذ ديسمبر 2022')
    })
  })

  describe('parseDecimal', () => {
    it('parses numbers and numeric strings', () => {
      expect(parseDecimal(1800)).toBe(1800)
      expect(parseDecimal('1800')).toBe(1800)
      expect(parseDecimal(' 45.5 ')).toBe(45.5)
      expect(parseDecimal('0')).toBe(0)
    })

    it('returns undefined for null, undefined, and empty strings without warning', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
      expect(parseDecimal(null)).toBeUndefined()
      expect(parseDecimal(undefined)).toBeUndefined()
      expect(parseDecimal('  ')).toBeUndefined()
      expect(warn).not.toHaveBeenCalled()
      warn.mockRestore()
    })

    it('returns undefined and warns for unparseable values instead of coercing to 0', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
      expect(parseDecimal('not-a-number')).toBeUndefined()
      expect(parseDecimal(NaN)).toBeUndefined()
      expect(parseDecimal({})).toBeUndefined()
      warn.mockRestore()
    })
  })
})
