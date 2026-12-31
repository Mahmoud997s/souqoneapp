import { CAR_SECTION } from '../../features/listing-form/sections/cars/section'
import { EMPTY_CAR_FORM } from '../../store/carWizardStore'
import type { CarFormData } from '../../types/carForm.types'
import { renderReview } from './sectionReview'

export const renderCarReview = (change: Partial<CarFormData>) =>
  renderReview(CAR_SECTION, { ...EMPTY_CAR_FORM, ...change })
