import { localDay, parseDay } from './calendarDay'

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
