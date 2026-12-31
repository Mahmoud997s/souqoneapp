import type { FormValues } from './types'

const dealOf = (values: FormValues) => (values as { dealType?: string }).dealType

export const isSale = (values: FormValues) => dealOf(values) === 'SALE'
export const isRental = (values: FormValues) => dealOf(values) === 'RENTAL'
export const isWanted = (values: FormValues) => dealOf(values) === 'WANTED'
