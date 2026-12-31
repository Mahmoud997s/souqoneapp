import type { User } from '../../../../types/auth.types'
import type { CarFormData } from '../../../../types/carForm.types'
import type { UnifiedCardItem } from '../../../../types/unified-card.types'
import { toCarValues } from '../../../../utils/cars/carWizardSubmitHelpers'
import { placeRefs } from '../../../../utils/formValues'
import { mapListingToCard } from '../../../../utils/mappers'

/** The form as a listing row, so the card reads it as it will read the published ad. */
export function carPreviewItem(form: CarFormData, seller: User | null, id = 'preview'): UnifiedCardItem {
  return mapListingToCard({
    ...toCarValues(form),
    id,
    currency: form.currency,
    make: form.make,
    model: form.model,
    images: form.images.map((photo) => photo.uri),
    ...placeRefs(form),
    user: seller,
  })
}
