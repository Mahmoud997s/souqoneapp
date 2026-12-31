import type { QueryClient } from '@tanstack/react-query'
import type { Href } from 'expo-router'
import type { ImageSource } from 'expo-image'
import type { HomeFeedEntityType } from '../home/api/homeFeedTypes'
import type { ListingDraftStore, ListingForm } from '../../store/listingDraftStore'
import type { User } from '../../types/auth.types'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import type { FormStep, FormValues } from './form/types'
import type { MappedBackendErrors } from './save/backendErrors'
import type { ListingEditStore } from './save/editStore'
import type { SectionDefinition } from './validateStep'

/** The words of a section whose ads are called ads. */
export const AD_WORDS = {
  submit: 'انشر الإعلان',
  editTitle: 'تعديل الإعلان',
  previewTitle: 'شكل إعلانك',
  published: 'مبروك! إعلانك صار منشور',
  view: 'شوف إعلانك',
  preview: 'شوف شكل الإعلان',
}

/** The step that follows a form's own: a look over the whole ad. */
export const REVIEW_STEP = { name: 'المراجعة', icon: 'eye' as const }

/** A published ad as its section's server answers it. */
export interface PublishedListing {
  id: string
  status?: string
}

export interface ListingApi<Form> {
  read: (id: string) => Promise<PublishedListing>
  create: (form: Form, urls: string[]) => Promise<{ data?: { id?: string } }>
  /** `opened` is the ad as the edit found it, to tell what was emptied. */
  update: (id: string, form: Form, urls: string[], opened: Form) => Promise<unknown>
}

/**
 * Everything one section of the marketplace tells the shared add, edit and draft pages. A section
 * writes its fields and rules; the pages, the saving and the drafts are the same for all of them.
 */
export interface ListingSection<Form extends ListingForm> {
  entityType: HomeFeedEntityType
  definition: SectionDefinition<Form>
  steps: readonly FormStep[]
  /** The fields a step asks for as the ad stands, which the form marks. */
  required: (step: number, values: FormValues) => readonly string[]
  draft: ListingDraftStore<Form>
  edit: ListingEditStore<Form>
  api: ListingApi<Form>
  invalidate: (client: QueryClient, id?: string) => Promise<unknown>
  mapBackendErrors: (error: unknown) => MappedBackendErrors
  /** Whether the draft holds anything worth keeping. */
  hasDraftData: (draft: { formData: Form; isDraft: boolean; currentStep: number }) => boolean
  /** The form as a listing row, so the card reads it as it will read the published ad. */
  preview: (form: Form, seller: User | null, id?: string) => UnifiedCardItem
  draftTitle: (form: Form) => string
  filePrefix: string
  /** `placeholder` stands for a missing photo; `published` is drawn over the success message. */
  art: { placeholder: ImageSource | number; published: number }
  routes: { browse: Href; add: Href; view: (id: string) => Href }
  words: {
    addTitle: string
    /** Absent where an account holds one only. */
    addAnother?: string
    submit: string
    editTitle: string
    previewTitle: string
    published: string
    view: string
    /** The button that shows the ad over the edit page. */
    preview: string
    /** What the last step offers a look at, where no review follows it. */
    previewNoun?: string
  }
  /** The last step publishes by itself: no review follows it, and it offers a look instead. */
  skipsReview?: boolean
  /** The picture that stands for the form; the first photo when absent. */
  cover?: (form: Form) => string | undefined
}
