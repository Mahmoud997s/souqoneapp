import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { Radius } from '../../../../constants/radius'
import { Spacing } from '../../../../constants/spacing'
import { Typography } from '../../../../constants/typography'
import type { OperatorPhoto } from '../../../../types/operatorForm.types'
import { operatorAvatarPermissionAdapter } from '../../../../utils/requestPermission'
import { useFieldError, useForm, useFormValue, useSetValues } from '../../form/context'
import type { FormValues, SpecRow } from '../../form/types'
import { usePickPhotos } from '../../form/usePickPhotos'
import { FieldErrorText } from '../../ui/FieldShell'
import { licencePhotosOf, operatorValues, portraitOf } from './values'

export const portraitRows = (values: FormValues): SpecRow[] => [
  { label: 'الصورة الشخصية', value: portraitOf(operatorValues(values).images) ? 'مضافة' : 'بدون' },
]

function usePortrait() {
  const images = useFormValue<OperatorPhoto[] | undefined>('images') ?? []
  const setValues = useSetValues()
  const { errors } = useForm()
  const replace = (portrait?: OperatorPhoto) => {
    setValues({ images: [...(portrait ? [{ ...portrait, isPortrait: true }] : []), ...licencePhotosOf(images)] })
    errors.getState().clear(['profileImageUrl'])
  }
  const { isPicking, pick } = usePickPhotos(operatorAvatarPermissionAdapter, ([photo]) => replace(photo))
  const portrait = portraitOf(images)
  // A tap takes the picture away, or asks for one.
  const press = () => {
    if (portrait) replace()
    else void pick(1)
  }
  return { portrait, isPicking, press }
}

/** The owner's own picture, which the card is saved with. */
export function PortraitField() {
  const { portrait, isPicking, press } = usePortrait()
  const error = useFieldError(['profileImageUrl'])

  return (
    <View style={s.field}>
      <Pressable
        testID="portrait"
        accessibilityRole="button"
        accessibilityLabel={portrait ? 'إزالة الصورة الشخصية' : 'أضف صورتك'}
        onPress={press}
        disabled={isPicking}
        style={s.row}
      >
        <Picture uri={portrait?.uri} isPicking={isPicking} />
        <View style={s.words}>
          <Text style={s.title}>{portrait ? 'صورتك مضافة' : 'أضف صورتك (اختياري)'}</Text>
          <Text style={s.sub}>{portrait ? 'اضغط لإزالتها. تنحفظ مع البطاقة' : 'الصورة تزيد الثقة في بطاقتك'}</Text>
        </View>
      </Pressable>
      <FieldErrorText name="profileImageUrl" error={error} />
    </View>
  )
}

function Picture({ uri, isPicking }: { uri?: string; isPicking: boolean }) {
  if (uri) return <Image source={{ uri }} style={s.picture} contentFit="cover" />
  return (
    <View style={[s.picture, s.empty]}>
      {isPicking ? <ActivityIndicator color={Colors.primary} /> : <Ionicons name="camera-outline" size={24} color={Colors.primaryStrong} />}
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    padding: Spacing.space4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  picture: { width: 64, height: 64, borderRadius: 32 },
  empty: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.paleMint },
  words: { flex: 1, gap: Spacing.space1 },
  title: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  sub: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
