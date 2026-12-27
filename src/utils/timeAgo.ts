const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/** One, two, three to ten, and more than ten of each. */
const UNIT_WORDS = {
  minute: ['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'],
  hour: ['ساعة', 'ساعتين', 'ساعات', 'ساعة'],
  day: ['يوم', 'يومين', 'أيام', 'يوم'],
  week: ['أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع'],
  month: ['شهر', 'شهرين', 'أشهر', 'شهر'],
  year: ['سنة', 'سنتين', 'سنوات', 'سنة'],
} as const

type Unit = keyof typeof UNIT_WORDS
/** 'now' under a minute, and for a clock that runs ahead of the phone's. */
type Elapsed = 'now' | { unit: Unit; count: number }

function elapsedSince(isoDate: string, now: Date): Elapsed | null {
  const ms = now.getTime() - new Date(isoDate).getTime()
  if (Number.isNaN(ms)) return null
  if (ms < MINUTE_MS) return 'now'
  if (ms < HOUR_MS) return { unit: 'minute', count: Math.floor(ms / MINUTE_MS) }
  if (ms < DAY_MS) return { unit: 'hour', count: Math.floor(ms / HOUR_MS) }
  const days = Math.floor(ms / DAY_MS)
  if (days < 7) return { unit: 'day', count: days }
  if (days < 30) return { unit: 'week', count: Math.floor(days / 7) }
  if (days < 365) return { unit: 'month', count: Math.floor(days / 30) }
  return { unit: 'year', count: Math.floor(days / 365) }
}

function countedAr({ unit, count }: { unit: Unit; count: number }): string {
  const [one, two, few, many] = UNIT_WORDS[unit]
  if (count === 1) return one
  if (count === 2) return two
  return `${count} ${count <= 10 ? few : many}`
}

/** "منذ 4 ساعات" on a listing's page, or '' for a date that can't be read. */
export function formatRelativeTimeAr(isoDate: string, now: Date = new Date()): string {
  const elapsed = elapsedSince(isoDate, now)
  if (!elapsed) return ''
  return elapsed === 'now' ? 'الآن' : `منذ ${countedAr(elapsed)}`
}

/** The same time in the words of a card: "الحين", "أمس", "قبل ساعتين". */
export function cardTimeAgo(isoDate: string, now: Date = new Date()): string {
  const elapsed = elapsedSince(isoDate, now)
  if (!elapsed) return ''
  if (elapsed === 'now') return 'الحين'
  return elapsed.unit === 'day' && elapsed.count === 1 ? 'أمس' : `قبل ${countedAr(elapsed)}`
}
