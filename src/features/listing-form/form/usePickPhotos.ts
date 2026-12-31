import { useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import type { FormPhoto } from '../../../utils/imageUpload'
import { requestPermission, type PermissionAdapter } from '../../../utils/requestPermission'
import { showErrorDialog } from '../../../utils/showErrorDialog'
import { useForm, useSetValues } from './context'

/** Adds photos to the form as it is when the choice arrives: what was shown can change meanwhile. */
export function useAddPhotos() {
  const { binding } = useForm()
  const setValues = useSetValues()
  return (added: readonly FormPhoto[]) =>
    setValues({ images: [...((binding.getValues() as { images?: FormPhoto[] }).images ?? []), ...added] })
}

/** Chooses from the phone's library; nothing is uploaded until the form is sent. */
export function usePickPhotos(permission: PermissionAdapter, add: (photos: FormPhoto[]) => void) {
  const [isPicking, setPicking] = useState(false)
  /** `limit` is how many more may be taken; absent for any number. */
  const pick = async (limit?: number) => {
    try {
      const { granted } = await requestPermission(permission)
      if (!granted) return
      setPicking(true)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: limit !== 1,
        quality: 0.8,
        selectionLimit: limit ?? 0,
      })
      if (!result.canceled && result.assets?.length) add(result.assets)
    } catch (error) {
      showErrorDialog(error, 'تعذر اختيار الصور، يرجى المحاولة مجدداً')
    } finally {
      setPicking(false)
    }
  }
  return { isPicking, pick }
}
