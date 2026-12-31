import { WORKING_DAYS_AR } from '../../../constants/services'
import { formatSingleTimeDisplay } from '../../../utils/workingTime'
import { formatServiceWorkingHours } from '../data/mappers/serviceFormatters'
import type { Schedule, WorkingHours } from './detailPage.types'

/** Oman keeps one clock all year. */
const OMAN_OFFSET_MS = 4 * 60 * 60 * 1000

/** Minutes after midnight of an «HH:mm» time, or null when there is none. */
function minutesOf(time: string | null): number | null {
  const [hours, minutes] = (time ?? '').split(':').map((part) => parseInt(part, 10))
  return Number.isNaN(hours) || minutes === undefined || Number.isNaN(minutes) ? null : hours * 60 + minutes
}

/** Whether the doors are open: a shift that ends after midnight belongs to the day it began. */
function isOpenAt({ days, open, close }: WorkingHours, dayIndex: number, minutes: number): boolean | null {
  const opens = minutesOf(open)
  const closes = minutesOf(close)
  if (opens === null || closes === null || days.length === 0) return null
  const works = (index: number) => days.includes(WORKING_DAYS_AR[(index + 7) % 7])
  if (closes > opens) return works(dayIndex) && minutes >= opens && minutes < closes
  return (works(dayIndex) && minutes >= opens) || (works(dayIndex - 1) && minutes < closes)
}

/** The words for the hours of one working day. */
function hoursText({ open, close }: WorkingHours): string {
  const opens = formatSingleTimeDisplay(open)
  const closes = formatSingleTimeDisplay(close)
  return opens && closes ? `${opens} – ${closes}` : (formatServiceWorkingHours(open, close) ?? 'يعمل')
}

/** The week of a service as its card lists it. Null when it gave neither days nor hours. */
export function scheduleOf(hours: WorkingHours, now: Date): Schedule | null {
  const span = formatServiceWorkingHours(hours.open, hours.close)
  if (hours.days.length === 0) {
    return span ? { rows: [{ day: 'ساعات العمل', hours: span, isToday: false }], isOpenNow: null } : null
  }
  const oman = new Date(now.getTime() + OMAN_OFFSET_MS)
  // The week is listed from Saturday.
  const today = (oman.getUTCDay() + 1) % 7
  const working = hoursText(hours)
  return {
    rows: WORKING_DAYS_AR.map((day, index) => ({
      day,
      hours: hours.days.includes(day) ? working : 'مغلق',
      isToday: index === today,
    })),
    isOpenNow: isOpenAt(hours, today, oman.getUTCHours() * 60 + oman.getUTCMinutes()),
  }
}
