import React from 'react'
import { WizardImagesStep } from '../../wizard/WizardImagesStep'
import { ServiceStep2Props } from '../../../types/serviceForm.types'
import { MAX_IMAGES_BY_SECTION } from '../../../constants/options/imageLimits'

export function ServiceStep2Images(props: ServiceStep2Props) {
  return (
    <WizardImagesStep
      {...props}
      maxImages={MAX_IMAGES_BY_SECTION.services}
      uploadTitle="إرفاق صور واضحة للخدمة أو المركز"
      requiredBadge="مطلوب"
      uploadBoxTestID="upload-box"
      removeTestIdStyle="image"
    />
  )
}
