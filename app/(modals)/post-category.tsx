import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  navigateToCarForm,
  navigateToBusForm,
  navigateToPartForm,
  navigateToServiceForm,
  navigateToEquipmentForm,
} from '../../src/components/ui/DraftResumePrompt'
import { POST_CATEGORIES, type PostCategoryId } from '../../src/constants/postCategories'
import { PostCategorySheet } from '../../src/components/post/PostCategorySheet'

const OPEN_FORM: Record<PostCategoryId, (method: 'replace') => void> = {
  cars: navigateToCarForm,
  buses: navigateToBusForm,
  equipment: navigateToEquipmentForm,
  services: navigateToServiceForm,
  parts: navigateToPartForm,
}

const openForm = (id: PostCategoryId) => OPEN_FORM[id]('replace')
const close = () => router.back()

export default function PostCategoryModal() {
  const insets = useSafeAreaInsets()
  return (
    <PostCategorySheet
      categories={POST_CATEGORIES}
      topInset={insets.top}
      bottomInset={insets.bottom}
      onSelectCategory={openForm}
      onCancel={close}
    />
  )
}
