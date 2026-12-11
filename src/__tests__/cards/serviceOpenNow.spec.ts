import { WORKING_DAYS_AR } from '../../constants/services'
import { getServiceOpenState, parseClockMinutes } from '../../utils/serviceOpenNow'

/** A moment given in Oman time (UTC+4). 2026-12-12 is a Saturday. */
const oman = (isoLocal: string) => new Date(`${isoLocal}+04:00`)

const SAT_TO_THU = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
const dayShift = { workingDays: SAT_TO_THU, workingHoursOpen: '08:00', workingHoursClose: '20:00' }

describe('parseClockMinutes', () => {
  it.each([
    ['08:00', 480],
    ['8:30', 510],
    ['00:00', 0],
    ['23:59', 1439],
    ['24:00', 1440],
  ])('%s is %i minutes', (value, minutes) => expect(parseClockMinutes(value)).toBe(minutes))

  it.each([undefined, '', '8', '25:00', '24:30', '10:60', '08:00 AM', 800])('%p is not a time', (value) => {
    expect(parseClockMinutes(value)).toBeUndefined()
  })
})

describe('getServiceOpenState in Oman time', () => {
  it('is open inside the hours on a working day', () => {
    expect(getServiceOpenState(dayShift, oman('2026-12-12T10:00:00'))).toBe('open')
  })

  it('opens on the opening minute and closes on the closing minute', () => {
    expect(getServiceOpenState(dayShift, oman('2026-12-12T08:00:00'))).toBe('open')
    expect(getServiceOpenState(dayShift, oman('2026-12-12T20:00:00'))).toBe('closed')
  })

  it('is closed before opening and after closing', () => {
    expect(getServiceOpenState(dayShift, oman('2026-12-12T07:59:00'))).toBe('closed')
    expect(getServiceOpenState(dayShift, oman('2026-12-12T21:00:00'))).toBe('closed')
  })

  it('is closed on a day off (Friday)', () => {
    expect(getServiceOpenState(dayShift, oman('2026-12-18T10:00:00'))).toBe('closed')
  })

  it('reads the clock in Oman, not in UTC: 06:30 UTC is 10:30 in Muscat', () => {
    expect(getServiceOpenState(dayShift, new Date('2026-12-12T06:30:00Z'))).toBe('open')
    // 17:00 UTC on Saturday is 21:00 in Muscat: closed, though 17:00 is inside the hours.
    expect(getServiceOpenState(dayShift, new Date('2026-12-12T17:00:00Z'))).toBe('closed')
  })

  it('uses the Oman day when the UTC day is still the day before', () => {
    // Friday 22:30 UTC is Saturday 02:30 in Muscat.
    const nightShift = { workingDays: ['السبت'], workingHoursOpen: '00:00', workingHoursClose: '04:00' }
    expect(getServiceOpenState(nightShift, new Date('2026-12-11T22:30:00Z'))).toBe('open')
  })

  describe('a shift that ends after midnight (22:00 to 02:00, Saturday only)', () => {
    const night = { workingDays: ['السبت'], workingHoursOpen: '22:00', workingHoursClose: '02:00' }

    it('is open on Saturday night', () => {
      expect(getServiceOpenState(night, oman('2026-12-12T23:00:00'))).toBe('open')
    })

    it('stays open after midnight, into Sunday', () => {
      expect(getServiceOpenState(night, oman('2026-12-13T01:30:00'))).toBe('open')
    })

    it('is closed early Saturday, because Friday is not a working day', () => {
      expect(getServiceOpenState(night, oman('2026-12-12T01:30:00'))).toBe('closed')
    })

    it('is closed from the closing time until the next opening', () => {
      expect(getServiceOpenState(night, oman('2026-12-13T02:00:00'))).toBe('closed')
      expect(getServiceOpenState(night, oman('2026-12-12T15:00:00'))).toBe('closed')
    })
  })

  it('treats equal opening and closing times as the whole day on working days', () => {
    const allDay = { workingDays: ['السبت'], workingHoursOpen: '00:00', workingHoursClose: '00:00' }
    expect(getServiceOpenState(allDay, oman('2026-12-12T03:00:00'))).toBe('open')
    expect(getServiceOpenState(allDay, oman('2026-12-13T03:00:00'))).toBe('closed')
  })

  it('knows every day name the service form offers', () => {
    // 2026-12-12 (Saturday) to 2026-12-18 (Friday), in the form's own order.
    WORKING_DAYS_AR.forEach((day, i) => {
      const onlyThatDay = { workingDays: [day], workingHoursOpen: '00:00', workingHoursClose: '23:59' }
      const date = `2026-12-${String(12 + i).padStart(2, '0')}T12:00:00`
      expect(getServiceOpenState(onlyThatDay, oman(date))).toBe('open')
    })
  })

  it('reads the web form day codes too (SAT, SUN, ...), the same as the Arabic names', () => {
    // The web service form saves 'SAT'..'THU'; the app saves Arabic names. Both reach the card.
    const web = { workingDays: ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'], workingHoursOpen: '08:00', workingHoursClose: '20:00' }
    expect(getServiceOpenState(web, oman('2026-12-12T10:00:00'))).toBe('open')
    expect(getServiceOpenState(web, oman('2026-12-18T10:00:00'))).toBe('closed')
    const codes = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI']
    codes.forEach((code, i) => {
      const date = `2026-12-${String(12 + i).padStart(2, '0')}T12:00:00`
      const onlyThatDay = { workingDays: [code.toLowerCase()], workingHoursOpen: '00:00', workingHoursClose: '23:59' }
      expect(getServiceOpenState(onlyThatDay, oman(date))).toBe('open')
    })
  })

  it.each([
    ['no working days', { workingHoursOpen: '08:00', workingHoursClose: '20:00' }],
    ['only day names it cannot read', { workingDays: ['weekdays', ''], workingHoursOpen: '08:00', workingHoursClose: '20:00' }],
    ['an empty days list', { workingDays: [], workingHoursOpen: '08:00', workingHoursClose: '20:00' }],
    ['no opening time', { workingDays: SAT_TO_THU, workingHoursClose: '20:00' }],
    ['no closing time', { workingDays: SAT_TO_THU, workingHoursOpen: '08:00' }],
    ['a time that is not HH:mm', { workingDays: SAT_TO_THU, workingHoursOpen: '8am', workingHoursClose: '20:00' }],
  ])('cannot tell with %s', (_name, schedule) => {
    expect(getServiceOpenState(schedule, oman('2026-12-12T10:00:00'))).toBeUndefined()
  })
})
