import { isRental, isWanted } from '../../form/deal'
import type { FormValues } from '../../form/types'
import type { CarFormData } from '../../../../types/carForm.types'

export const carValues = (values: FormValues) => values as Partial<CarFormData>
export const isForSaleOrWanted = (values: FormValues) => !isRental(values)
export const hasMileage = (values: FormValues) => !isWanted(values) && carValues(values).condition !== 'NEW'
