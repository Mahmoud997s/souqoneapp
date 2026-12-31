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
import { CarPublished } from './CarPublished'
import { DraftBar } from './DraftBar'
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
  const { save, isSubmitting, uploadProgress } = useSaveCar(carDraftTarget, {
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
  return { current, goTo, next, handleBack, isSubmitting, uploadProgress }
}

function CarForm(props: CarFormProps) {
  const { current, goTo, next, handleBack, isSubmitting, uploadProgress } = useCarSteps(props)
  const { errors } = props
  const clear = () =>
    confirmClearDraft(() => {
      useCarWizardStore.getState().resetForm()
      errors.getState().show({})
    })

  return (
    <WizardFrame
      title="إضافة سيارة"
      rail={RAIL}
      current={current}
      steps={CAR_STEPS}
      required={requiredCarFields}
      banner={<DraftBar onClear={clear} />}
      submitLabel="انشر الإعلان"
      isSubmitting={isSubmitting}
      progress={uploadProgress.total > 0 ? `جاري رفع الصور ${uploadProgress.done} من ${uploadProgress.total}` : undefined}
      onBack={handleBack}
      onBackTo={goTo}
      onNext={next}
    >
      <CarReview onEdit={goTo} />
    </WizardFrame>
  )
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
