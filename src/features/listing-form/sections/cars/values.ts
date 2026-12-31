import type { FormValues } from '../../form/types'
import type { CarFormData } from '../../../../types/carForm.types'

export const carValues = (values: FormValues) => values as Partial<CarFormData>
export const isWanted = (values: FormValues) => carValues(values).dealType === 'WANTED'
export const isRental = (values: FormValues) => carValues(values).dealType === 'RENTAL'
export const isForSaleOrWanted = (values: FormValues) => !isRental(values)
export const hasMileage = (values: FormValues) => !isWanted(values) && carValues(values).condition !== 'NEW'
