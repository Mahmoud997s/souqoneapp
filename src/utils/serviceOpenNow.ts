/**
 * Whether a service is open right now, in Oman time, from its working days and hours.
 *
 * Oman (Asia/Muscat) is UTC+4 all year and has no daylight saving, so the clock is the UTC
 * clock moved by four hours; this avoids relying on the device's time-zone data.
 *
 * Days are the Arabic names the server stores ('السبت', 'الأحد', ...). Hours are "HH:mm".
 * A shift that ends after midnight (open 22:00, close 02:00) belongs to the day it starts on.
 * Equal open and close times mean the service works the whole day.
 */

const OMAN_UTC_OFFSET_MINUTES = 4 * 60
const MINUTES_PER_DAY = 24 * 60

/** Day names in the order of Date#getUTCDay (Sunday first), spelled as WORKING_DAYS_AR spells them. */
const DAY_NAMES_BY_INDEX = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const

export type ServiceOpenState = 'open' | 'closed'

export interface ServiceSchedule {
  workingDays?: string[]
  workingHoursOpen?: string
  workingHoursClose?: string
}

/** "HH:mm" to minutes after midnight; "24:00" is the end of the day. Undefined when it is not a time. */
export function parseClockMinutes(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (minutes > 59) return undefined
  if (hours === 24 && minutes === 0) return MINUTES_PER_DAY
  if (hours > 23) return undefined
  return hours * 60 + minutes
}

/**
 * 'open' or 'closed' in Oman time at `now`. Undefined when the schedule cannot tell:
 * no working days, or an opening or closing time that is missing or not "HH:mm".
 */
export function getServiceOpenState(
  schedule: ServiceSchedule,
  now: Date = new Date(),
): ServiceOpenState | undefined {
  const open = parseClockMinutes(schedule.workingHoursOpen)
  const close = parseClockMinutes(schedule.workingHoursClose)
  const days = (schedule.workingDays ?? []).map((d) => d.trim())
  if (open === undefined || close === undefined || days.length === 0) return undefined

  const omanNow = new Date(now.getTime() + OMAN_UTC_OFFSET_MINUTES * 60 * 1000)
  const dayIndex = omanNow.getUTCDay()
  const minuteOfDay = omanNow.getUTCHours() * 60 + omanNow.getUTCMinutes()
  const worksToday = days.includes(DAY_NAMES_BY_INDEX[dayIndex])
  const workedYesterday = days.includes(DAY_NAMES_BY_INDEX[(dayIndex + 6) % 7])

  let isOpen: boolean
  if (open === close) {
    isOpen = worksToday
  } else if (open < close) {
    isOpen = worksToday && minuteOfDay >= open && minuteOfDay < close
  } else {
    isOpen = (worksToday && minuteOfDay >= open) || (workedYesterday && minuteOfDay < close)
  }
  return isOpen ? 'open' : 'closed'
}
