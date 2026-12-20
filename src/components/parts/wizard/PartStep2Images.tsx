import React from 'react'
import { WizardImagesStep } from '../../wizard/WizardImagesStep'
import { PartStep2Props } from '../../../types/partForm.types'
import { MAX_IMAGES_BY_SECTION } from '../../../constants/options/imageLimits'

export function PartStep2Images(props: PartStep2Props) {
  return (
    <WizardImagesStep
      {...props}
      maxImages={MAX_IMAGES_BY_SECTION.parts}
      uploadTitle="إرفاق صور واضحة لقطعة الغيار"
    />
  )
}
