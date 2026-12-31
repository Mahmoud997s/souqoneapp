import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { Radius } from '../../../../constants/radius'
import { Spacing } from '../../../../constants/spacing'
import { Typography } from '../../../../constants/typography'
import type { OperatorPhoto } from '../../../../types/operatorForm.types'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { operatorCertPermissionAdapter } from '../../../../utils/requestPermission'
import { useFieldError, useForm, useFormValue, useSetValues } from '../../form/context'
import { joined } from '../../form/summaries'
import type { FormValues, SpecRow } from '../../form/types'
import { usePickPhotos } from '../../form/usePickPhotos'
import { AddRow } from '../../ui/AddRow'
import { FieldErrorText } from '../../ui/FieldShell'
import { licencePhotosOf, operatorValues } from './values'

export function licenceRows(values: FormValues): SpecRow[] {
  const { certifications = [], images } = operatorValues(values)
  const pictured = licencePhotosOf(images).length
  const value = joined(...certifications, pictured > 0 ? countAr(pictured, COUNT_WORDS.photo) : '')
  return value ? [{ label: 'الرخص والشهادات', value, isWide: true }] : []
}

function useLicences() {
  const images = useFormValue<OperatorPhoto[] | undefined>('images') ?? []
  const written = useFormValue<string[] | undefined>('certifications') ?? []
  const setValues = useSetValues()
  const { errors } = useForm()
  // Either kind answers the field's error.
  const change = (patch: FormValues) => {
    setValues(patch)
    errors.getState().clear(['certifications'])
  }
  const { isPicking, pick } = usePickPhotos(operatorCertPermissionAdapter, (added) => change({ images: [...images, ...added] }))
  return {
    photos: licencePhotosOf(images),
    written,
    isPicking,
    pick: () => void pick(),
    write: (licence: string) => {
      if (!written.includes(licence)) change({ certifications: [...written, licence] })
    },
    removePhoto: (uri: string) => change({ images: images.filter((photo) => photo.uri !== uri) }),
    removeWritten: (licence: string) => change({ certifications: written.filter((other) => other !== licence) }),
  }
}

/** The licences and certificates: a picture of each, or its name. Pictures are uploaded with the card. */
export function LicencesField() {
  const licences = useLicences()
  const error = useFieldError(['certifications'])

  return (
    <View style={s.field}>
      <Pressable testID="add-licence-photo" accessibilityRole="button" onPress={licences.pick} disabled={licences.isPicking} style={s.drop}>
        {licences.isPicking ? <ActivityIndicator color={Colors.primary} /> : <Ionicons name="camera-outline" size={20} color={Colors.primaryStrong} />}
        <Text style={s.dropWord}>أرفق صورة الرخصة أو الشهادة، أو اكتبها تحت</Text>
      </Pressable>
      {licences.photos.map((photo, index) => (
        <Row
          key={photo.uri}
          testID={`remove-licence-photo-${index}`}
          lead={<Image source={{ uri: photo.uri }} style={s.thumb} contentFit="cover" />}
          title={`صورة رخصة ${index + 1}`}
          onRemove={() => licences.removePhoto(photo.uri)}
        />
      ))}
      {licences.written.map((licence, index) => (
        <Row
          key={licence}
          testID={`remove-licence-${index}`}
          lead={<Ionicons name="ribbon-outline" size={20} color={Colors.primaryStrong} />}
          title={licence}
          onRemove={() => licences.removeWritten(licence)}
        />
      ))}
      <AddRow name="certifications" placeholder="مثال: رخصة قيادة ثقيلة" onAdd={licences.write} />
      <FieldErrorText name="certifications" error={error} />
    </View>
  )
}

interface RowProps {
  testID: string
  lead: React.ReactNode
  title: string
  onRemove: () => void
}

function Row({ testID, lead, title, onRemove }: RowProps) {
  return (
    <View style={s.row}>
      <View style={s.lead}>{lead}</View>
      <Text style={s.title} numberOfLines={2}>
        {title}
      </Text>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`حذف ${title}`} onPress={onRemove} style={s.remove}>
        <Ionicons name="close" size={18} color={Colors.textMuted} />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  drop: {
    alignItems: 'center',
    gap: Spacing.space2,
    padding: Spacing.space4,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
  },
  dropWord: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  lead: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.paleMint,
  },
  thumb: { width: 42, height: 42 },
  title: { flex: 1, ...Typography.body.regular, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  remove: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
})
