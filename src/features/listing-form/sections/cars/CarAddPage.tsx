import { useState } from 'react'
import { router, Stack } from 'expo-router'
import { CarStep5Review } from '../../../../components/cars/wizard/CarStep5Review'
import { ProfilePhoneGuardView } from '../../../../components/profile/ProfilePhoneGuardView'
import { hasMeaningfulCarData } from '../../../../components/ui/DraftResumePrompt'
import { useProfilePhoneGuard } from '../../../../hooks/useProfilePhoneGuard'
import { useWizardExitGuard } from '../../../../hooks/useWizardExitGuard'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import { useEndEditOnLeave } from '../../../../store/draftAside'
import { confirmClearDraft } from '../../../../utils/confirmClearDraft'
import { FormProvider, useErrorsStore, type ErrorsStore } from '../../form/context'
import { WizardFrame } from '../../pages/WizardFrame'
import { CarPublished } from './CarPublished'
import { DraftBar } from './DraftBar'
import { requiredCarFields } from './required'
import { CAR_STEPS } from './steps'
import { carBinding, useCarEditDirty } from './store'
import { useSaveCar, type SavedCar } from './useSaveCar'
import { validateCarStep } from './validate'

const RAIL = [...CAR_STEPS, { name: 'المراجعة', icon: 'eye-outline' as const }]

export function CarAddPage() {
  useEndEditOnLeave(useCarWizardStore)
  const { hasPhone } = useProfilePhoneGuard()
  const errors = useErrorsStore()
  const [published, setPublished] = useState<SavedCar | null>(null)
  const isEdit = useCarWizardStore((state) => Boolean(state.formData.editMode))

  if (!hasPhone && !isEdit) {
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
      <CarForm errors={errors} isEdit={isEdit} onSaved={setPublished} />
    </FormProvider>
  )
}

interface CarFormProps {
  errors: ErrorsStore
  isEdit: boolean
  onSaved: (saved: SavedCar) => void
}

/** Moving between the steps, and leaving: each step is checked before the next. */
function useCarSteps({ errors, isEdit, onSaved }: CarFormProps) {
  const current = useCarWizardStore((state) => state.currentStep)
  const listingId = useCarWizardStore((state) => (state.formData.editMode ? state.formData.editListingId : undefined))
  const hasData = useCarWizardStore((state) => hasMeaningfulCarData(state))
  const isDirty = useCarEditDirty(listingId)
  const goTo = (step: number) => {
    errors.getState().show({})
    useCarWizardStore.getState().setStep(step)
  }
  const { save, isSubmitting, uploadProgress } = useSaveCar({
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
    isEditMode: isEdit,
    hasData,
    isDirty,
    isSubmitting,
    isPublished: false,
    onPrevStep: () => goTo(current - 1),
  })
  return { current, goTo, next, handleBack, isSubmitting, uploadProgress }
}

function CarForm(props: CarFormProps) {
  const { current, goTo, next, handleBack, isSubmitting, uploadProgress } = useCarSteps(props)
  const { errors, isEdit } = props
  const clear = () =>
    confirmClearDraft(() => {
      useCarWizardStore.getState().resetForm()
      errors.getState().show({})
    })

  return (
    <WizardFrame
      title={isEdit ? 'تعديل إعلان السيارة' : 'إضافة سيارة'}
      rail={RAIL}
      current={current}
      steps={CAR_STEPS}
      required={requiredCarFields}
      banner={isEdit ? undefined : <DraftBar onClear={clear} />}
      submitLabel={isEdit ? 'حفظ التعديلات' : 'انشر الإعلان'}
      isSubmitting={isSubmitting}
      progress={uploadProgress.total > 0 ? `جاري رفع الصور ${uploadProgress.done} من ${uploadProgress.total}` : undefined}
      onBack={handleBack}
      onBackTo={goTo}
      onNext={next}
    >
      <CarReview onEditStep={goTo} />
    </WizardFrame>
  )
}

/** The review reads the whole ad, so only it draws again for any change. */
function CarReview({ onEditStep }: { onEditStep: (step: number) => void }) {
  const formData = useCarWizardStore((state) => state.formData)
  return <CarStep5Review formData={formData} onEditStep={onEditStep} />
}
