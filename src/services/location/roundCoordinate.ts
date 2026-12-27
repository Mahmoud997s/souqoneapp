import type { PhonePoint } from './phoneLocation'

/** Decimal places kept from a GPS reading before it is sent: 2 places is about 1.1 km. */
const DECIMALS = 2

/** Rounds a latitude or longitude on the phone, so the exact spot is never sent. */
export function roundCoordinate(value: number): number {
  const f = 10 ** DECIMALS
  return Math.round(value * f) / f
}

/** One name for every spot of the same kilometre. */
export const kilometreKey = ({ lat, lng }: PhonePoint) => `${roundCoordinate(lat)},${roundCoordinate(lng)}`
