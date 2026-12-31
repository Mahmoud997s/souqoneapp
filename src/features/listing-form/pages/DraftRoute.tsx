import { router } from 'expo-router'
import type { ListingForm } from '../../../store/listingDraftStore'
import { confirmClearDraft } from '../../../utils/confirmClearDraft'
import { cardTimeAgo } from '../../../utils/timeAgo'
import { REVIEW_STEP, type ListingSection } from '../section'
import { DraftPage } from './DraftPage'
import { DRAFT_KEPT, FormBoundary } from './FormBoundary'

const WARNING = 'هل أنت متأكد؟ سيتم حذف جميع البيانات المدخلة.'

/** A section's saved draft, read from its store. */
export function DraftRoute<Form extends ListingForm>(props: { section: ListingSection<Form> }) {
  return (
    <FormBoundary fallbackHref={props.section.routes.browse} reassurance={DRAFT_KEPT}>
      <SavedDraft {...props} />
    </FormBoundary>
  )
}

function SavedDraft<Form extends ListingForm>({ section }: { section: ListingSection<Form> }) {
  const form = section.draft((state) => state.formData)
  const current = section.draft((state) => state.currentStep)
  const savedAt = section.draft((state) => state.savedAt)
  const photo = form.images[0]?.uri
  const clearThen = (go: () => void) => () =>
    confirmClearDraft(() => {
      section.draft.getState().resetForm()
      go()
    }, WARNING)

  return (
    <DraftPage
      title={section.draftTitle(form) || 'بدون عنوان'}
      image={photo ? { uri: photo } : section.art.placeholder}
      steps={[...section.steps, REVIEW_STEP]}
      current={current}
      savedLabel={savedAt ? cardTimeAgo(new Date(savedAt).toISOString()) : ''}
      onResume={() => router.replace(section.routes.add)}
      onFresh={clearThen(() => router.replace(section.routes.add))}
      onDiscard={clearThen(() => router.back())}
    />
  )
}
