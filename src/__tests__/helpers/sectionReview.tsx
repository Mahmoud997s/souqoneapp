import React from 'react'
import { render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReviewPage } from '../../features/listing-form/pages/ReviewPage'
import type { ListingSection } from '../../features/listing-form/section'
import type { ListingForm } from '../../store/listingDraftStore'

/** The add form's review of an ad, as the page draws it. */
export function renderReview<Form extends ListingForm>(section: ListingSection<Form>, change: Partial<Form>) {
  const form: Form = { ...section.draft.getState().formData, ...change }
  // The preview's card has its heart, which asks the query client.
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ReviewPage
        item={section.preview(form, null)}
        steps={section.steps}
        values={form}
        photos={form.images.map((photo) => photo.uri)}
        onEdit={jest.fn()}
      />
    </QueryClientProvider>,
  )
}
