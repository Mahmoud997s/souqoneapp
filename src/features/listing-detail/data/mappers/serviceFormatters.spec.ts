import {
  formatServiceWorkingHours,
  formatServicePrice,
  sanitizeWebsiteUrl,
} from './serviceFormatters'
import { normalizeArabicDayName, formatWorkingDays, formatSingleTimeDisplay } from '../../../../utils/workingTime'

describe('serviceFormatters', () => {
  describe('normalizeArabicDayName', () => {
    it('normalizes Arabic day variations', () => {
      expect(normalizeArabicDayName('السبت')).toBe('السبت')
      expect(normalizeArabicDayName('سبت')).toBe('السبت')
      expect(normalizeArabicDayName('الأحد')).toBe('الأحد')
      expect(normalizeArabicDayName('الاحد')).toBe('الأحد')
      expect(normalizeArabicDayName('الإثنين')).toBe('الاثنين')
      expect(normalizeArabicDayName('الاثنين')).toBe('الاثنين')
      expect(normalizeArabicDayName('الثلاثاء')).toBe('الثلاثاء')
      expect(normalizeArabicDayName('الأربعاء')).toBe('الأربعاء')
      expect(normalizeArabicDayName('الاربعاء')).toBe('الأربعاء')
      expect(normalizeArabicDayName('الخميس')).toBe('الخميس')
      expect(normalizeArabicDayName('الجمعة')).toBe('الجمعة')
    })

    it('normalizes English day keys (case-insensitive and short)', () => {
      expect(normalizeArabicDayName('SATURDAY')).toBe('السبت')
      expect(normalizeArabicDayName('Sunday')).toBe('الأحد')
      expect(normalizeArabicDayName('mon')).toBe('الاثنين')
      expect(normalizeArabicDayName('tue')).toBe('الثلاثاء')
      expect(normalizeArabicDayName('Wednesday')).toBe('الأربعاء')
      expect(normalizeArabicDayName('THU')).toBe('الخميس')
      expect(normalizeArabicDayName('fri')).toBe('الجمعة')
    })

    it('normalizes numbers 0-6 (numeric and string)', () => {
      expect(normalizeArabicDayName(0)).toBe('الأحد')
      expect(normalizeArabicDayName(1)).toBe('الاثنين')
      expect(normalizeArabicDayName(6)).toBe('السبت')
      expect(normalizeArabicDayName('0')).toBe('الأحد')
      expect(normalizeArabicDayName('5')).toBe('الجمعة')
    })

    it('skips unknown or invalid values returning null', () => {
      expect(normalizeArabicDayName(null)).toBeNull()
      expect(normalizeArabicDayName(undefined)).toBeNull()
      expect(normalizeArabicDayName('')).toBeNull()
      expect(normalizeArabicDayName('funday')).toBeNull()
      expect(normalizeArabicDayName(7)).toBeNull()
      expect(normalizeArabicDayName(-1)).toBeNull()
      expect(normalizeArabicDayName({})).toBeNull()
    })

    it('guards against prototype pollution keys and returns null', () => {
      expect(normalizeArabicDayName('constructor')).toBeNull()
      expect(normalizeArabicDayName('__proto__')).toBeNull()
      expect(normalizeArabicDayName('toString')).toBeNull()
      expect(normalizeArabicDayName('valueOf')).toBeNull()
    })
  })

  describe('formatWorkingDays', () => {
    it('names each day once, in the order given, and skips what it cannot name', () => {
      expect(formatWorkingDays(['sat', 'Sunday', 'الجمعة', 'fri', 'unknown'])).toEqual(['السبت', 'الأحد', 'الجمعة'])
    })

    it('handles empty or missing arrays safely', () => {
      expect(formatWorkingDays([])).toEqual([])
      expect(formatWorkingDays(undefined)).toEqual([])
    })
  })

  describe('formatServiceWorkingHours', () => {
    it('formats 24h open and close to Arabic 12h range', () => {
      const hours = formatServiceWorkingHours('08:00', '18:30')
      expect(hours).toBe('من 08:00 ص إلى 06:30 م')
    })

    it('handles 12:00 PM and midnight correctly', () => {
      expect(formatSingleTimeDisplay('12:00')).toBe('12:00 م')
      expect(formatSingleTimeDisplay('00:00')).toBe('12:00 ص')
    })

    it('handles single boundary', () => {
      expect(formatServiceWorkingHours('09:00', null)).toBe('يبدأ العمل 09:00 ص')
      expect(formatServiceWorkingHours(null, '22:00')).toBe('حتى 10:00 م')
    })

    it('returns undefined if both null or invalid', () => {
      expect(formatServiceWorkingHours(null, undefined)).toBeUndefined()
      expect(formatServiceWorkingHours('invalid', '')).toBeUndefined()
    })
  })

  describe('formatServicePrice', () => {
    it.each([
      [20, null, 'من 20 ر.ع', 'السعر يبدأ من'],
      [20, 20, '20 ر.ع', 'سعر ثابت'],
      [30, 15, 'من 30 ر.ع', 'السعر يبدأ من'],
      [null, 50, 'حتى 50 ر.ع', 'سعر الخدمة'],
      [0, 0, 'اسأل عن السعر', 'سعر الخدمة'],
      [null, null, 'اسأل عن السعر', 'سعر الخدمة'],
    ])('writes from %p to %p as «%s», %s', (from, to, text, caption) => {
      expect(formatServicePrice(from, to, 'OMR')).toEqual({ text, caption })
    })

    it('writes a range in words and as its two ends', () => {
      expect(formatServicePrice(1500, 3000, 'OMR')).toEqual({
        text: 'من 1,500 إلى 3,000 ر.ع',
        caption: 'نطاق السعر',
        range: { from: '1,500', to: '3,000', unit: 'ر.ع' },
      })
    })
  })

  describe('sanitizeWebsiteUrl', () => {
    it('accepts safe http and https URLs and generates displayUrl', () => {
      const res = sanitizeWebsiteUrl('https://auto-care.om/services/')
      expect(res).toEqual({
        url: 'https://auto-care.om/services/',
        displayUrl: 'auto-care.om/services',
      })
    })

    it('adds https to bare domains', () => {
      const res = sanitizeWebsiteUrl('garage-alstar.com')
      expect(res).toEqual({
        url: 'https://garage-alstar.com',
        displayUrl: 'garage-alstar.com',
      })
    })

    it('rejects unsafe schemes', () => {
      expect(sanitizeWebsiteUrl('javascript:alert(1)')).toBeUndefined()
      expect(sanitizeWebsiteUrl('data:text/html;base64,...')).toBeUndefined()
      expect(sanitizeWebsiteUrl('file:///etc/passwd')).toBeUndefined()
    })

    it('rejects URLs with embedded user credentials (spoofing protection)', () => {
      expect(sanitizeWebsiteUrl('https://trusted.com@evil.com')).toBeUndefined()
      expect(sanitizeWebsiteUrl('https://user:pass@evil.com/path')).toBeUndefined()
    })

    it('handles invalid or empty inputs gracefully', () => {
      expect(sanitizeWebsiteUrl('')).toBeUndefined()
      expect(sanitizeWebsiteUrl(null)).toBeUndefined()
      expect(sanitizeWebsiteUrl('not a domain')).toBeUndefined()
    })
  })
})
