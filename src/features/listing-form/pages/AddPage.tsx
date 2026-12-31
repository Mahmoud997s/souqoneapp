import { useState } from 'react'
import { router, Stack } from 'expo-router'
import { ProfilePhoneGuardView } from '../../../components/profile/ProfilePhoneGuardView'
import { useProfilePhoneGuard } from '../../../hooks/useProfilePhoneGuard'
import { useWizardExitGuard } from '../../../hooks/useWizardExitGuard'
import { useAuthStore } from '../../../store/authStore'
import type { ListingForm } from '../../../store/listingDraftStore'
import { confirmClearDraft } from '../../../utils/confirmClearDraft'
import { FormProvider, useErrorsStore, type ErrorsStore } from '../form/context'
import { storeBinding } from '../save/binding'
import { draftTarget } from '../save/targets'
import { useSaveListing, type SavedListing } from '../save/useSaveListing'
import type { ListingSection } from '../section'
import { ClearDraftLink } from '../ui/ClearDraftLink'
import { FormButton } from '../ui/FormButton'
import { PreviewSheet } from '../ui/PreviewSheet'
import { SavedPill } from '../ui/FormBar'
import { UploadOverlay, type Upload } from '../ui/UploadOverlay'
import { validateStep } from '../validateStep'
import { DRAFT_KEPT, FormBoundary } from './FormBoundary'
import { PublishedPage } from './PublishedPage'
import { ReviewPage } from './ReviewPage'
import { WizardFrame } from './WizardFrame'

const REVIEW = { name: 'المراجعة', icon: 'eye' as const }

/** A section's new ad: its steps, the review, and what stands once published. */
export function AddPage<Form extends ListingForm>(props: { section: ListingSection<Form> }) {
  return (
    <FormBoundary fallbackHref={props.section.routes.browse} reassurance={DRAFT_KEPT}>
      <Adding {...props} />
    </FormBoundary>
  )
}

function Adding<Form extends ListingForm>({ section }: { section: ListingSection<Form> }) {
  const { hasPhone } = useProfilePhoneGuard()
  const errors = useErrorsStore()
  const [published, setPublished] = useState<SavedListing | null>(null)

  if (!hasPhone) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView title={section.words.addTitle} onBack={() => router.back()} />
      </>
    )
  }
  if (published) return <PublishedPage section={section} saved={published} onAnother={() => setPublished(null)} />
  return (
    <FormProvider binding={storeBinding(section.draft)} errors={errors}>
      <AddForm section={section} errors={errors} onSaved={setPublished} />
    </FormProvider>
  )
}

interface AddFormProps<Form extends ListingForm> {
  section: ListingSection<Form>
  errors: ErrorsStore
  onSaved: (saved: SavedListing) => void
}

/** Moving between the steps, and leaving: each step is checked before the next. */
function useAddSteps<Form extends ListingForm>({ section, errors, onSaved }: AddFormProps<Form>) {
  const { draft, definition, steps } = section
  const current = draft((state) => state.currentStep)
  const hasData = draft((state) => section.hasDraftData(state))
  const goTo = (step: number) => {
    errors.getState().show({})
    draft.getState().setStep(step)
  }
  const { save, isSubmitting, sending } = useSaveListing(section, draftTarget(section), {
    onFieldErrors: (fieldErrors, step) => {
      if (step !== null) draft.getState().setStep(step)
      errors.getState().show({ ...errors.getState().errors, ...fieldErrors })
    },
    onSaved,
  })
  const next = () => {
    const check = validateStep(definition, current, draft.getState().formData)
    errors.getState().show(check.errors)
    if (!check.isValid) return
    const isLast = current > steps.length || (section.skipsReview && current === steps.length)
    if (isLast) save()
    else draft.getState().nextStep()
  }
  const { handleBack } = useWizardExitGuard({
    currentStep: current,
    isEditMode: false,
    hasData,
    isDirty: false,
    isSubmitting,
    isPublished: false,
    onPrevStep: () => goTo(current - 1),
  })
  return { current, goTo, next, handleBack, isSubmitting, sending }
}

function AddForm<Form extends ListingForm>(props: AddFormProps<Form>) {
  const { section, errors } = props
  const { current, goTo, next, handleBack, isSubmitting, sending } = useAddSteps(props)
  const clear = () =>
    confirmClearDraft(() => {
      section.draft.getState().resetForm()
      errors.getState().show({})
    })

  return (
    <>
      <WizardFrame
        title={section.words.addTitle}
        rail={section.skipsReview ? section.steps : [...section.steps, REVIEW]}
        current={current}
        steps={section.steps}
        required={section.required}
        barEnd={<SavedPill />}
        below={<Below section={section} current={current} onClear={clear} />}
        submitLabel={section.words.submit}
        isSubmitting={isSubmitting}
        onBack={handleBack}
        onBackTo={goTo}
        onNext={next}
      >
        <Review section={section} onEdit={goTo} />
      </WizardFrame>
      {sending ? <Sending section={section} sending={sending} /> : null}
    </>
  )
}

/** What stands under a step: starting over under the first, a look at the ad under a last one. */
function Below<Form extends ListingForm>({ section, current, onClear }: { section: ListingSection<Form>; current: number; onClear: () => void }) {
  if (current === 1) return <ClearDraft section={section} onClear={onClear} />
  return section.skipsReview && current === section.steps.length ? <Look section={section} /> : null
}

/** Shows the card as it will be, where no review does. */
function Look<Form extends ListingForm>({ section }: { section: ListingSection<Form> }) {
  const form = section.draft((state) => state.formData)
  const seller = useAuthStore((state) => state.user)
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <FormButton testID="add-preview" title={`شوف شكل ${section.words.previewNoun}`} variant="plain" icon="eye" onPress={() => setOpen(true)} />
      <PreviewSheet item={section.preview(form, seller)} title={section.words.previewTitle} isOpen={isOpen} onClose={() => setOpen(false)} />
    </>
  )
}

/** Offers to start over, once there is something to lose. */
function ClearDraft<Form extends ListingForm>({ section, onClear }: { section: ListingSection<Form>; onClear: () => void }) {
  const isStarted = section.draft((state) => Boolean(state.formData.title || state.formData.description))
  return isStarted ? <ClearDraftLink onClear={onClear} /> : null
}

function Sending<Form extends ListingForm>({ section, sending }: { section: ListingSection<Form>; sending: Upload }) {
  const images = section.draft((state) => state.formData.images)
  return <UploadOverlay upload={sending} photos={images.map((photo) => photo.uri)} />
}

/** The review reads the whole ad, so only it draws again for any change. */
function Review<Form extends ListingForm>({ section, onEdit }: { section: ListingSection<Form>; onEdit: (step: number) => void }) {
  const form = section.draft((state) => state.formData)
  const seller = useAuthStore((state) => state.user)
  return (
    <ReviewPage
      item={section.preview(form, seller)}
      steps={section.steps}
      values={form}
      photos={form.images.map((photo) => photo.uri)}
      onEdit={onEdit}
    />
  )
}
