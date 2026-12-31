import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { FormIcon } from '../../../components/ui/FormIcon'
import { toastService } from '../../../store/toastStore'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import type { FormPhoto } from '../../../utils/imageUpload'
import { mediaLibraryAdapter } from '../../../utils/requestPermission'
import { FieldErrorText } from '../ui/FieldShell'
import { look } from '../ui/look'
import { PhotoStrip } from '../ui/PhotoStrip'
import { useFieldError, useForm, useFormValue, useSetValues } from './context'
import type { IconName } from './types'
import { useAddPhotos, usePickPhotos } from './usePickPhotos'

export interface PhotoTip {
  icon: IconName
  label: string
}

export interface PhotosFieldProps {
  max: number
  /** The picture of the empty box. */
  art: number
  emptyTitle: string
  isOptional: boolean
  /** The shots worth taking, shown before the first photo. */
  tips: readonly PhotoTip[]
}

const LIBRARY = {
  ...mediaLibraryAdapter,
  deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور الإعلان',
  blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور الإعلان',
}

/** A wanted ad may go without photos; every other deal needs them. */
export function DealPhotosField(props: Omit<PhotosFieldProps, 'isOptional'>) {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return <PhotosField {...props} isOptional={isOptional} />
}

export function PhotosField(props: PhotosFieldProps) {
  const { max, art, emptyTitle, isOptional, tips } = props
  const { binding } = useForm()
  const photos = useFormValue<FormPhoto[] | undefined>('images') ?? []
  const error = useFieldError(['images'])
  const setValues = useSetValues()
  const change = (images: FormPhoto[]) => setValues({ images })
  const { isPicking, pick: pickPhotos } = usePickPhotos(LIBRARY, useAddPhotos())
  const open = () => {
    if (photos.length >= max) {
      toastService.show({ kind: 'warning', title: `الحد الأقصى ${countAr(max, COUNT_WORDS.photo)}` })
      return
    }
    void pickPhotos(max - photos.length)
  }

  // Nothing chosen yet, so there is nothing to keep on screen while the choice is read.
  if (isPicking && photos.length === 0) {
    return (
      <View style={[look.drop, s.drop]}>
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
          onPress={open}
          style={[look.drop, s.drop, error ? look.wrong : null]}
        >
          <Image source={art} style={s.art} contentFit="contain" />
          <Text style={s.title}>{emptyTitle}</Text>
          <Text style={s.sub}>
            {`من المعرض، حتى ${countAr(max, COUNT_WORDS.photo)}${isOptional ? '. اختيارية في «مطلوب»' : ''}`}
          </Text>
          <View style={s.addPill}>
            <FormIcon name="plus" size={18} stroke={2.4} color={Colors.primaryStrong} />
            <Text style={s.addWord}>إضافة صور</Text>
          </View>
        </Pressable>
      ) : (
        <PhotoStrip
          photos={photos}
          max={max}
          onChange={change}
          onAdd={open}
          isAdding={isPicking}
          note={binding.isEdit ? 'الحذف ما يصير إلا بعد الحفظ' : undefined}
        />
      )}
      <FieldErrorText name="images" error={error} />
      {photos.length === 0 ? <Tips tips={tips} /> : null}
    </View>
  )
}

function Tips({ tips }: { tips: readonly PhotoTip[] }) {
  return (
    <>
      <Text style={s.tipsTitle}>صور تنصحك فيها</Text>
      <View style={s.tips}>
        {tips.map((tip) => (
          <View key={tip.label} style={s.tip}>
            <FormIcon name={tip.icon} size={22} color={Colors.primaryStrong} />
            <Text style={s.tipWord}>{tip.label}</Text>
          </View>
        ))}
      </View>
    </>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space3 },
  drop: { paddingVertical: Spacing.space6 },
  art: { width: 200, height: 112 },
  title: { ...FormTypography.section.heavy, color: Colors.cardTitle, textAlign: 'center' },
  sub: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center' },
  addPill: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: 18,
    borderRadius: 17,
    backgroundColor: Colors.cardMintSurface,
  },
  addWord: { ...Typography.lead.heavy, color: Colors.primaryStrong },
  tipsTitle: { ...look.words, ...Typography.body.heavy, color: Colors.cardTitle, paddingHorizontal: Spacing.space1, paddingTop: 6 },
  tips: { flexDirection: 'row', gap: Spacing.space2 },
  tip: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.space1,
    paddingVertical: 10,
    paddingHorizontal: Spacing.space1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  tipWord: { ...Typography.tiny.bold, color: Colors.cardSecondary, textAlign: 'center' },
})
