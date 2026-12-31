import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { listingsApi } from '../../../../api/listings'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { LISTING_STATUS_LABELS } from '../../../../constants/listingStatus'
import { getCardModel } from '../../../../components/cards/model/cardModel'
import { AppButton } from '../../../../components/ui/AppButton'
import { SheetFrame } from '../../../../components/ui/SheetFrame'
import { useWizardExitGuard } from '../../../../hooks/useWizardExitGuard'
import { parseEditStartStep } from '../../../../navigation/listingRoutes'
import { useAuthStore } from '../../../../store/authStore'
import { toastService } from '../../../../store/toastStore'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { FormProvider, useErrorsStore, type ErrorsStore } from '../../form/context'
import { EditGate, leaveTo } from '../../pages/EditGate'
import { EditHub } from '../../pages/EditHub'
import { FormPage } from '../../pages/FormPage'
import { StepSection } from '../../pages/StepSection'
import { PreviewCard } from '../../ui/PreviewCard'
import { CarPublished } from './CarPublished'
import { changedSteps } from './changes'
import { carEditBinding, useCarEditStore } from './editStore'
import { carPreviewItem } from './preview'
import { requiredCarFields } from './required'
import { CAR_STEPS } from './steps'
import { carEditTarget } from './targets'
import { useSaveCar, type SavedCar } from './useSaveCar'
import { validateCarStep } from './validate'

const PHOTOS_STEP = CAR_STEPS.findIndex((step) => step.isPhotos) + 1
const HOME = '/cars/browse'

const fetchCar = async (id: string) => unwrapApiData(await listingsApi.getById(id)) as CarDetailApi

export function CarEditPage() {
  const params = useLocalSearchParams<{ id?: string; step?: string }>()
  const id = params.id?.trim() ?? ''
  const errors = useErrorsStore()
  const open = useCarEditStore((state) => state.open)
  const isOpen = useCarEditStore((state) => id !== '' && state.listingId === id)
  useEffect(() => () => useCarEditStore.getState().close(), [])

  return (
    <EditGate id={id} section="cars" fetch={fetchCar} open={open} isOpen={isOpen} fallbackHref={HOME}>
      <FormProvider binding={carEditBinding} errors={errors}>
        <CarEditor errors={errors} startsAtPhotos={parseEditStartStep(params.step) === 'images'} />
      </FormProvider>
    </EditGate>
  )
}

/** Which section is open, saving, and leaving. */
function useCarEditor(errors: ErrorsStore, startsAtPhotos: boolean) {
  const [section, setSection] = useState<number | null>(startsAtPhotos ? PHOTOS_STEP : null)
  const [saved, setSaved] = useState<SavedCar | null>(null)
  const isDirty = useCarEditStore((state) => changedSteps(state.form, state.opened).length > 0)
  const openSection = (number: number) => {
    errors.getState().show({})
    setSection(number)
  }
  const { save, isSubmitting, uploadProgress } = useSaveCar(carEditTarget, {
    onFieldErrors: (fieldErrors, step) => {
      if (step !== null) setSection(step)
      errors.getState().show(fieldErrors)
    },
    onSaved: setSaved,
  })
  /** Leaving a section checks it first. */
  const done = () => {
    if (section === null) return
    const check = validateCarStep(section, useCarEditStore.getState().form)
    errors.getState().show(check.errors)
    if (check.isValid) setSection(null)
  }
  const { handleBack } = useWizardExitGuard({
    currentStep: section === null ? 1 : 2,
    isEditMode: true,
    hasData: false,
    isDirty,
    isSubmitting,
    isPublished: saved !== null,
    onPrevStep: done,
    onExit: leaveTo(HOME),
  })
  const progress = uploadProgress.total > 0 ? `جاري رفع الصور ${uploadProgress.done} من ${uploadProgress.total}` : undefined
  return { section, openSection, done, saved, save, isSubmitting, progress, handleBack }
}

interface CarEditorProps {
  errors: ErrorsStore
  startsAtPhotos: boolean
}

function CarEditor({ errors, startsAtPhotos }: CarEditorProps) {
  const editor = useCarEditor(errors, startsAtPhotos)
  const { section } = editor

  if (editor.saved) return <CarPublished saved={editor.saved} />
  if (section === null) return <CarHub {...editor} />
  return (
    <FormPage
      title={CAR_STEPS[section - 1].title}
      onBack={editor.handleBack}
      scrollKey={section}
      footer={
        <View style={s.fill}>
          <AppButton testID="edit-section-done" title="تم" size="sm" onPress={editor.done} />
        </View>
      }
    >
      {(scrollTo) => (
        <StepSection number={section} step={CAR_STEPS[section - 1]} required={requiredCarFields} scrollTo={scrollTo} />
      )}
    </FormPage>
  )
}

const revert = () =>
  toastService.confirm({
    title: 'ترجّع الإعلان مثل ما كان؟',
    message: 'بتنلغي كل التعديلات اللي ما حفظتها.',
    intent: 'danger',
    confirmLabel: 'ارجع للأصل',
    cancelLabel: 'لا، خليها',
    onConfirm: () => useCarEditStore.getState().revert(),
  })

/** The hub reads the whole ad, so only it draws again for any change. */
function CarHub({ openSection, save, isSubmitting, progress, handleBack }: ReturnType<typeof useCarEditor>) {
  const form = useCarEditStore((state) => state.form)
  const opened = useCarEditStore((state) => state.opened)
  const status = useCarEditStore((state) => state.status)
  const listingId = useCarEditStore((state) => state.listingId)
  const seller = useAuthStore((state) => state.user)
  const [isPreviewing, setPreviewing] = useState(false)
  const item = carPreviewItem(form, seller, listingId)
  const { title, priceLabel } = getCardModel(item)
  const photos = form.images.map((photo) => photo.uri)

  return (
    <>
      <EditHub
        title="تعديل الإعلان"
        ad={{
          title,
          priceLabel,
          status: LISTING_STATUS_LABELS[status as keyof typeof LISTING_STATUS_LABELS] ?? '',
          image: photos[0] ? { uri: photos[0] } : CAR_BODY_IMAGES.SUV,
        }}
        steps={CAR_STEPS}
        values={form}
        photos={photos}
        changed={changedSteps(form, opened)}
        isSubmitting={isSubmitting}
        progress={progress}
        onBack={handleBack}
        onOpen={openSection}
        onPreview={() => setPreviewing(true)}
        onRevert={revert}
        onSave={save}
      />
      <SheetFrame
        testID="preview"
        isOpen={isPreviewing}
        title="شكل إعلانك"
        closeLabel="إغلاق"
        onClose={() => setPreviewing(false)}
      >
        <PreviewCard item={item} />
      </SheetFrame>
    </>
  )
}

const s = StyleSheet.create({ fill: { flex: 1 } })
