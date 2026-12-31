import React from 'react'
import { render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReviewPage } from '../../features/listing-form/pages/ReviewPage'
import { carPreviewItem } from '../../features/listing-form/sections/cars/preview'
import { CAR_STEPS } from '../../features/listing-form/sections/cars/steps'
import { EMPTY_CAR_FORM } from '../../store/carWizardStore'
import type { CarFormData } from '../../types/carForm.types'

/** The add form's review of a car, as the page draws it. */
export function renderCarReview(change: Partial<CarFormData>) {
  const form: CarFormData = { ...EMPTY_CAR_FORM, ...change }
  // The preview's card has its heart, which asks the query client.
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ReviewPage
        item={carPreviewItem(form, null)}
        steps={CAR_STEPS}
        values={form}
        photos={form.images.map((photo) => photo.uri)}
        onEdit={jest.fn()}
      />
    </QueryClientProvider>,
  )
}
