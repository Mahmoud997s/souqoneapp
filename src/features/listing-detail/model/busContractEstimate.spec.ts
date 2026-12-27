import { computeBusContractEstimate } from './busContractEstimate'

const NOW = new Date('2026-10-20T12:00:00.000Z')
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString()

describe('computeBusContractEstimate', () => {
  it('works out what is left of a contract and what it pays against the price', () => {
    const estimate = computeBusContractEstimate({ price: 24000, monthlyIncome: 600, expiryIso: '2027-10-20T12:00:00.000Z' }, NOW)

    expect(estimate).toEqual({
      remainingMonths: 12,
      remainingIncome: 7200,
      recoveryPercent: 30,
      annualYieldPercent: 30,
      paybackMonths: 40,
    })
  })

  it.each([
    ['ten days are left', daysFromNow(10), 1],
    ['it ends now', daysFromNow(0), 0],
    ['it ended yesterday', daysFromNow(-1), 0],
  ])('counts whole months when %s', (_when, expiryIso, months) => {
    const estimate = computeBusContractEstimate({ price: 10000, monthlyIncome: 500, expiryIso }, NOW)

    expect(estimate.remainingMonths).toBe(months)
    expect(estimate.remainingIncome).toBe(500 * months)
    expect(estimate.recoveryPercent).toBe(5 * months)
  })

  it.each([
    ['there is no end date', undefined],
    ['the end date cannot be read', 'soon'],
  ])('takes the contract’s length when %s', (_when, expiryIso) => {
    const estimate = computeBusContractEstimate({ price: 12000, monthlyIncome: 600, durationMonths: 18, expiryIso }, NOW)

    expect(estimate.remainingMonths).toBe(18)
    expect(estimate.recoveryPercent).toBe(90)
  })

  it('says nothing about what is left when neither is known, and still what the price earns', () => {
    const estimate = computeBusContractEstimate({ price: 12000, monthlyIncome: 600 }, NOW)

    expect(estimate).toEqual({
      remainingMonths: null,
      remainingIncome: null,
      recoveryPercent: null,
      annualYieldPercent: 60,
      paybackMonths: 20,
    })
  })

  it('has no figure against a price that is on request', () => {
    const estimate = computeBusContractEstimate({ price: 0, monthlyIncome: 500, durationMonths: 10 }, NOW)

    expect(estimate).toEqual({
      remainingMonths: 10,
      remainingIncome: 5000,
      recoveryPercent: null,
      annualYieldPercent: null,
      paybackMonths: null,
    })
  })

  it('lets the recovery pass 100 percent', () => {
    const estimate = computeBusContractEstimate({ price: 10000, monthlyIncome: 600, durationMonths: 24 }, NOW)

    expect(estimate.recoveryPercent).toBe(144)
  })
})
