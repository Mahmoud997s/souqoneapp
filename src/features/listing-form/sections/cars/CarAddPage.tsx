import { useState } from 'react'
import { router, Stack } from 'expo-router'
import { ProfilePhoneGuardView } from '../../../../components/profile/ProfilePhoneGuardView'
import { hasMeaningfulCarData } from '../../../../components/ui/DraftResumePrompt'
import { useProfilePhoneGuard } from '../../../../hooks/useProfilePhoneGuard'
import { useWizardExitGuard } from '../../../../hooks/useWizardExitGuard'
import { useAuthStore } from '../../../../store/authStore'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import { confirmClearDraft } from '../../../../utils/confirmClearDraft'
import { FormProvider, useErrorsStore, type ErrorsStore } from '../../form/context'
import { ReviewPage } from '../../pages/ReviewPage'
import { WizardFrame } from '../../pages/WizardFrame'
import { ClearDraftLink } from '../../ui/ClearDraftLink'
import { SavedPill } from '../../ui/FormBar'
import { UploadOverlay, type Upload } from '../../ui/UploadOverlay'
import { CarPublished } from './CarPublished'
import { carPreviewItem } from './preview'
import { requiredCarFields } from './required'
import { CAR_STEPS } from './steps'
import { carBinding } from './store'
import { carDraftTarget } from './targets'
import { useSaveCar, type SavedCar } from './useSaveCar'
import { validateCarStep } from './validate'

const RAIL = [...CAR_STEPS, { name: 'المراجعة', icon: 'eye-outline' as const }]

export function CarAddPage() {
  const { hasPhone } = useProfilePhoneGuard()
  const errors = useErrorsStore()
  const [published, setPublished] = useState<SavedCar | null>(null)

  if (!hasPhone) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView title="إضافة إعلان سيارة" onBack={() => router.back()} />
      </>
    )
  }
  if (published) return <CarPublished saved={published} onAnother={() => setPublished(null)} />
  return (
    <FormProvider binding={carBinding} errors={errors}>
      <CarForm errors={errors} onSaved={setPublished} />
    </FormProvider>
  )
}

interface CarFormProps {
  errors: ErrorsStore
  onSaved: (saved: SavedCar) => void
}

/** Moving between the steps, and leaving: each step is checked before the next. */
function useCarSteps({ errors, onSaved }: CarFormProps) {
  const current = useCarWizardStore((state) => state.currentStep)
  const hasData = useCarWizardStore((state) => hasMeaningfulCarData(state))
  const goTo = (step: number) => {
    errors.getState().show({})
    useCarWizardStore.getState().setStep(step)
  }
  const { save, isSubmitting, sending } = useSaveCar(carDraftTarget, {
    onFieldErrors: (fieldErrors, step) => {
      if (step !== null) useCarWizardStore.getState().setStep(step)
      errors.getState().show({ ...errors.getState().errors, ...fieldErrors })
    },
    onSaved,
  })
  const next = () => {
    const check = validateCarStep(current, useCarWizardStore.getState().formData)
    errors.getState().show(check.errors)
    if (!check.isValid) return
    if (current < RAIL.length) useCarWizardStore.getState().nextStep()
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
  return { current, goTo, next, handleBack, isSubmitting, sending }
}

function CarForm(props: CarFormProps) {
  const { current, goTo, next, handleBack, isSubmitting, sending } = useCarSteps(props)
  const { errors } = props
  const clear = () =>
    confirmClearDraft(() => {
      useCarWizardStore.getState().resetForm()
      errors.getState().show({})
    })

  return (
    <>
      <WizardFrame
        title="إضافة سيارة"
        rail={RAIL}
        current={current}
        steps={CAR_STEPS}
        required={requiredCarFields}
        barEnd={<SavedPill />}
        below={current === 1 ? <ClearDraft onClear={clear} /> : null}
        submitLabel="انشر الإعلان"
        isSubmitting={isSubmitting}
        onBack={handleBack}
        onBackTo={goTo}
        onNext={next}
      >
        <CarReview onEdit={goTo} />
      </WizardFrame>
      {sending ? <CarSending sending={sending} /> : null}
    </>
  )
}

/** Offers to start over, once there is something to lose. */
function ClearDraft({ onClear }: { onClear: () => void }) {
  const isStarted = useCarWizardStore((state) => Boolean(state.formData.title || state.formData.description))
  return isStarted ? <ClearDraftLink onClear={onClear} /> : null
}

function CarSending({ sending }: { sending: Upload }) {
  const images = useCarWizardStore((state) => state.formData.images)
  return <UploadOverlay upload={sending} photos={images.map((photo) => photo.uri)} />
}

/** The review reads the whole ad, so only it draws again for any change. */
function CarReview({ onEdit }: { onEdit: (step: number) => void }) {
  const form = useCarWizardStore((state) => state.formData)
  const seller = useAuthStore((state) => state.user)
  return (
    <ReviewPage
      item={carPreviewItem(form, seller)}
      steps={CAR_STEPS}
      values={form}
      photos={form.images.map((photo) => photo.uri)}
      onEdit={onEdit}
    />
  )
}
