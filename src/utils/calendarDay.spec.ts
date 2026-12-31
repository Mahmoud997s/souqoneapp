import { localDay, localTime, parseDay, parseTime } from './calendarDay'

describe('calendar days', () => {
  it("is the phone's day, also when UTC is still on the day before", () => {
    // Half past one in the morning of the 15th in Oman.
    const picked = new Date('2027-01-14T21:30:00Z')
    jest.spyOn(picked, 'getFullYear').mockReturnValue(2027)
    jest.spyOn(picked, 'getMonth').mockReturnValue(0)
    jest.spyOn(picked, 'getDate').mockReturnValue(15)

    expect(localDay(picked)).toBe('2027-01-15')
  })

  it('reads a day back as the same day', () => {
    expect(localDay(parseDay('2027-03-05')!)).toBe('2027-03-05')
    expect(parseDay('')).toBeUndefined()
  })
})

describe('clock times', () => {
  it('reads a time back as the same time', () => {
    expect(localTime(parseTime('07:05')!)).toBe('07:05')
    expect(localTime(parseTime('23:59')!)).toBe('23:59')
  })

  it('reads nothing from a text that holds no time', () => {
    expect(parseTime('')).toBeUndefined()
    expect(parseTime('7:5')).toBeUndefined()
  })
})
