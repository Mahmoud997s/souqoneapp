import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { toastService } from '../../../store/toastStore'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import type { FormPhoto } from '../../../utils/imageUpload'
import { mediaLibraryAdapter, requestPermission } from '../../../utils/requestPermission'
import { showErrorDialog } from '../../../utils/showErrorDialog'
import { FieldErrorText } from '../ui/FieldShell'
import { PhotoStrip } from '../ui/PhotoStrip'
import { useFieldError, useFormValue, useSetValues } from './context'

export interface PhotosFieldProps {
  max: number
  /** The picture of the empty box. */
  art: number
  emptyTitle: string
  isOptional: boolean
}

/** Chooses from the phone's library; nothing is uploaded until the ad is sent. */
function usePickPhotos(photos: readonly FormPhoto[], max: number, add: (photos: FormPhoto[]) => void) {
  const [isPicking, setPicking] = useState(false)
  const pick = async () => {
    if (photos.length >= max) {
      toastService.show({ kind: 'warning', title: `الحد الأقصى ${countAr(max, COUNT_WORDS.photo)}` })
      return
    }
    try {
      const permission = await requestPermission({
        ...mediaLibraryAdapter,
        titleAr: 'إذن الوصول مطلوب',
        deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور الإعلان',
        blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور الإعلان',
      })
      if (!permission.granted) return
      setPicking(true)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: max - photos.length,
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

export function PhotosField({ max, art, emptyTitle, isOptional }: PhotosFieldProps) {
  const photos = useFormValue<FormPhoto[] | undefined>('images') ?? []
  const error = useFieldError(['images'])
  const setValues = useSetValues()
  const change = (images: FormPhoto[]) => setValues({ images })
  const { isPicking, pick } = usePickPhotos(photos, max, (added) => change([...photos, ...added]))

  if (isPicking) {
    return (
      <View style={s.drop}>
        <ActivityIndicator color={Colors.primary} />
        <Text style={s.sub}>جاري معالجة الصور المختارة...</Text>
      </View>
    )
  }

  return (
    <View style={s.field}>
      {photos.length === 0 ? (
        <Pressable
          testID="upload-action-box"
          accessibilityRole="button"
          accessibilityLabel={emptyTitle}
          onPress={pick}
          style={[s.drop, error ? s.dropError : null]}
        >
          <Image source={art} style={s.art} contentFit="contain" />
          <Text style={s.title}>{emptyTitle}</Text>
          <Text style={s.sub}>
            {`من المعرض، حتى ${countAr(max, COUNT_WORDS.photo)}${isOptional ? '. اختيارية في «مطلوب»' : ''}`}
          </Text>
          <View style={s.addPill}>
            <Ionicons name="add" size={18} color={Colors.primaryStrong} />
            <Text style={s.addWord}>إضافة صور</Text>
          </View>
        </Pressable>
      ) : (
        <PhotoStrip photos={photos} max={max} onChange={change} onAdd={pick} />
      )}
      <FieldErrorText name="images" error={error} />
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  drop: {
    alignItems: 'center',
    gap: Spacing.space2,
    paddingVertical: Spacing.space6,
    paddingHorizontal: Spacing.space4,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  dropError: { borderColor: Colors.error },
  art: { width: 200, height: 100 },
  title: { ...Typography.title.heavy, color: Colors.text, textAlign: 'center' },
  sub: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'center' },
  addPill: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space4,
    borderRadius: Radius.md,
    backgroundColor: Colors.paleMint,
  },
  addWord: { ...Typography.body.heavy, color: Colors.primaryStrong },
})
