import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  navigateToCarForm,
  navigateToBusForm,
  navigateToPartForm,
  navigateToServiceForm,
  navigateToEquipmentForm,
} from '../../src/components/ui/DraftResumePrompt'
import { POST_CATEGORIES } from '../../src/constants/postCategories'
import { PostCategorySheet } from '../../src/components/post/PostCategorySheet'

export default function PostCategoryModal() {
  const insets = useSafeAreaInsets()

  const handleSelect = (categoryId: string) => {
    if (categoryId === 'equipment') {
      navigateToEquipmentForm('replace')
      return
    }

    if (categoryId === 'cars') {
      navigateToCarForm('replace')
      return
    }

    if (categoryId === 'buses') {
      navigateToBusForm('replace')
      return
    }

    if (categoryId === 'parts') {
      navigateToPartForm('replace')
      return
    }

    if (categoryId === 'services') {
      navigateToServiceForm('replace')
      return
    }
  }

  return (
    <PostCategorySheet
      categories={POST_CATEGORIES}
      topInset={insets.top}
      bottomInset={insets.bottom}
      onSelectCategory={handleSelect}
      onCancel={() => router.back()}
    />
  )
}
