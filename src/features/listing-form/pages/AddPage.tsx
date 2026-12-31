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
import { DraftBar } from '../ui/DraftBar'
import { validateStep } from '../validateStep'
import { PublishedPage } from './PublishedPage'
import { ReviewPage } from './ReviewPage'
import { WizardFrame } from './WizardFrame'

const REVIEW = { name: 'المراجعة', icon: 'eye-outline' as const }

/** A section's new ad: its steps, the review, and what stands once published. */
export function AddPage<Form extends ListingForm>({ section }: { section: ListingSection<Form> }) {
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
  const { save, isSubmitting, progress } = useSaveListing(section, draftTarget(section), {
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
    if (current <= steps.length) draft.getState().nextStep()
    else save()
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
  return { current, goTo, next, handleBack, isSubmitting, progress }
}

function AddForm<Form extends ListingForm>(props: AddFormProps<Form>) {
  const { section, errors } = props
  const { current, goTo, next, handleBack, isSubmitting, progress } = useAddSteps(props)
  const clear = () =>
    confirmClearDraft(() => {
      section.draft.getState().resetForm()
      errors.getState().show({})
    })

  return (
    <WizardFrame
      title={section.words.addTitle}
      rail={[...section.steps, REVIEW]}
      current={current}
      steps={section.steps}
      required={section.required}
      banner={<DraftBar onClear={clear} />}
      submitLabel={section.words.submit}
      isSubmitting={isSubmitting}
      progress={progress}
      onBack={handleBack}
      onBackTo={goTo}
      onNext={next}
    >
      <Review section={section} onEdit={goTo} />
    </WizardFrame>
  )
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
