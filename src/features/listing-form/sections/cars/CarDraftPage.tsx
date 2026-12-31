import { router } from 'expo-router'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import { confirmClearDraft } from '../../../../utils/confirmClearDraft'
import { cardTimeAgo } from '../../../../utils/timeAgo'
import { DraftPage } from '../../pages/DraftPage'
import { CAR_STEPS } from './steps'

const STEPS = [...CAR_STEPS, { name: 'المراجعة' }]
const WARNING = 'هل أنت متأكد؟ سيتم حذف جميع البيانات المدخلة.'

export function CarDraftPage() {
  const form = useCarWizardStore((state) => state.formData)
  const current = useCarWizardStore((state) => state.currentStep)
  const savedAt = useCarWizardStore((state) => state.savedAt)
  const photo = form.images[0]?.uri
  const clearThen = (go: () => void) => () =>
    confirmClearDraft(() => {
      useCarWizardStore.getState().resetForm()
      go()
    }, WARNING)

  return (
    <DraftPage
      title={form.title || [form.make, form.model].filter(Boolean).join(' ') || 'بدون عنوان'}
      image={photo ? { uri: photo } : CAR_BODY_IMAGES.SUV}
      steps={STEPS}
      current={current}
      savedLabel={savedAt ? cardTimeAgo(new Date(savedAt).toISOString()) : ''}
      onResume={() => router.replace('/cars/new')}
      onFresh={clearThen(() => router.replace('/cars/new'))}
      onDiscard={clearThen(() => router.back())}
    />
  )
}
