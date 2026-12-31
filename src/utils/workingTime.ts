/** The days and times of a working week, as every screen that reads or writes them spells them. */


const DAY_CANONICAL_MAP: Record<string, string> = {
  // Arabic variations
  السبت: 'السبت',
  سبت: 'السبت',
  الأحد: 'الأحد',
  الاحد: 'الأحد',
  أحد: 'الأحد',
  احد: 'الأحد',
  الإثنين: 'الاثنين',
  الاثنين: 'الاثنين',
  إثنين: 'الاثنين',
  اثنين: 'الاثنين',
  الثلاثاء: 'الثلاثاء',
  ثلاثاء: 'الثلاثاء',
  الأربعاء: 'الأربعاء',
  الاربعاء: 'الأربعاء',
  أربعاء: 'الأربعاء',
  اربعاء: 'الأربعاء',
  الخميس: 'الخميس',
  خميس: 'الخميس',
  الجمعة: 'الجمعة',
  جمعة: 'الجمعة',

  // English full (case-insensitive)
  saturday: 'السبت',
  sunday: 'الأحد',
  monday: 'الاثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',

  // English short
  sat: 'السبت',
  sun: 'الأحد',
  mon: 'الاثنين',
  tue: 'الثلاثاء',
  tues: 'الثلاثاء',
  wed: 'الأربعاء',
  thu: 'الخميس',
  thur: 'الخميس',
  thurs: 'الخميس',
  fri: 'الجمعة',
}

// Map numbers 0-6 where 0=Sunday (JS standard) or 0=Saturday (Arabic week start)
const NUM_DAY_MAP_JS: Record<number, string> = {
  0: 'الأحد',
  1: 'الاثنين',
  2: 'الثلاثاء',
  3: 'الأربعاء',
  4: 'الخميس',
  5: 'الجمعة',
  6: 'السبت',
}

/**
 * Normalizes any day name representation (Arabic string, English string, short key, number 0-6)
 * to canonical Arabic day name. Unknown or invalid values return null (skipped, never shown raw).
 */
export function normalizeArabicDayName(day: unknown): string | null {
  if (day === null || day === undefined) return null

  if (typeof day === 'number') {
    if (day >= 0 && day <= 6 && Number.isInteger(day)) {
      return NUM_DAY_MAP_JS[day] ?? null
    }
    return null
  }

  if (typeof day === 'string') {
    const trimmed = day.trim().toLowerCase()
    if (!trimmed) return null

    // Check if numeric string '0'..'6'
    if (/^[0-6]$/.test(trimmed)) {
      const n = parseInt(trimmed, 10)
      return NUM_DAY_MAP_JS[n] ?? null
    }

    if (Object.prototype.hasOwnProperty.call(DAY_CANONICAL_MAP, trimmed)) {
      return DAY_CANONICAL_MAP[trimmed]
    }
  }

  return null
}

/** The canonical names of a list of raw day inputs, each once. */
export function formatWorkingDays(days?: unknown[]): string[] {
  if (!Array.isArray(days)) return []
  const names = days.map(normalizeArabicDayName).filter((name): name is string => name !== null)
  return [...new Set(names)]
}

/**
 * Formats 24h time string ('08:00', '18:30') into Arabic 12h display ('08:00 ص', '06:30 م').
 */
export function formatSingleTimeDisplay(timeStr?: string | null): string | null {
  if (!timeStr || typeof timeStr !== 'string') return null
  const parts = timeStr.trim().split(':')
  if (parts.length < 2) return null

  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  if (isNaN(h) || isNaN(m)) return null

  const period = h >= 12 ? 'م' : 'ص'
  const displayHours = h % 12 === 0 ? 12 : h % 12
  const displayMinutes = String(m).padStart(2, '0')
  return `${String(displayHours).padStart(2, '0')}:${displayMinutes} ${period}`
}
