import { scheduleOf } from '../model/schedule'

const WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
/** A moment given by Oman's clock: Thursday 2026-12-24 unless another day is named. */
const oman = (time: string, day = '2026-12-24') => new Date(`${day}T${time}:00+04:00`)

describe('scheduleOf', () => {
  it('lists the week from Saturday, with today marked and the day off closed', () => {
    const schedule = scheduleOf({ days: WEEK, open: '08:00', close: '17:00' }, oman('10:00'))
    expect(schedule?.rows.map(({ day }) => day)).toEqual([...WEEK, 'الجمعة'])
    expect(schedule?.rows.filter(({ isToday }) => isToday).map(({ day }) => day)).toEqual(['الخميس'])
    expect(schedule?.rows[0].hours).toBe('08:00 ص – 05:00 م')
    expect(schedule?.rows[6].hours).toBe('مغلق')
  })

  it.each([
    ['07:59', false],
    ['08:00', true],
    ['16:59', true],
    ['17:00', false],
  ])('at %s by Oman time says open is %p', (time, isOpen) => {
    expect(scheduleOf({ days: WEEK, open: '08:00', close: '17:00' }, oman(time))?.isOpenNow).toBe(isOpen)
  })

  it('is closed all of the day off', () => {
    expect(scheduleOf({ days: WEEK, open: '08:00', close: '17:00' }, oman('10:00', '2026-12-25'))?.isOpenNow).toBe(false)
  })

  it('keeps a shift that ends after midnight with the day it began', () => {
    const night = { days: ['الخميس'], open: '20:00', close: '02:00' }
    expect(scheduleOf(night, oman('21:00'))?.isOpenNow).toBe(true)
    expect(scheduleOf(night, oman('01:00', '2026-12-25'))?.isOpenNow).toBe(true)
    expect(scheduleOf(night, oman('21:00', '2026-12-25'))?.isOpenNow).toBe(false)
    expect(scheduleOf(night, oman('01:00'))?.isOpenNow).toBe(false)
  })

  it('does not claim to know whether it is open without both days and hours', () => {
    expect(scheduleOf({ days: WEEK, open: null, close: null }, oman('10:00'))?.isOpenNow).toBeNull()
    expect(scheduleOf({ days: WEEK, open: '08:00', close: null }, oman('10:00'))?.isOpenNow).toBeNull()
    expect(scheduleOf({ days: [], open: '08:00', close: '17:00' }, oman('10:00'))).toEqual({
      rows: [{ day: 'ساعات العمل', hours: 'من 08:00 ص إلى 05:00 م', isToday: false }],
      isOpenNow: null,
    })
  })

  it('is nothing when the ad gave neither days nor hours', () => {
    expect(scheduleOf({ days: [], open: null, close: null }, oman('10:00'))).toBeNull()
  })
})
