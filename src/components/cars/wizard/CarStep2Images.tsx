import React from 'react'
import { WizardImagesStep } from '../../wizard/WizardImagesStep'
import { CarStep2Props } from '../../../types/carForm.types'
import { MAX_IMAGES_BY_SECTION } from '../../../constants/options/imageLimits'

export function CarStep2Images(props: CarStep2Props) {
  return (
    <WizardImagesStep
      {...props}
      maxImages={MAX_IMAGES_BY_SECTION.cars}
      uploadTitle="إرفاق صور واضحة للسيارة"
    />
  )
}
