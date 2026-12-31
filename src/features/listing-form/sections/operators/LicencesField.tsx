import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { FormIcon } from '../../../../components/ui/FormIcon'
import { Colors } from '../../../../constants/colors'
import { Spacing } from '../../../../constants/spacing'
import { FormTypography, Typography } from '../../../../constants/typography'
import { FORM_CONTRACT } from '../../contract/validateValues'
import type { OperatorPhoto } from '../../../../types/operatorForm.types'
import { operatorCertPermissionAdapter } from '../../../../utils/requestPermission'
import { useFieldError, useForm, useFormValue, useSetValues } from '../../form/context'
import type { FormValues } from '../../form/types'
import { useAddPhotos, usePickPhotos } from '../../form/usePickPhotos'
import { AddRow } from '../../ui/AddRow'
import { FieldErrorText } from '../../ui/FieldShell'
import { IconTile } from '../../ui/FormCard'
import { look } from '../../ui/look'
import { licencePhotosOf } from './values'

function useLicences() {
  const images = useFormValue<OperatorPhoto[] | undefined>('images') ?? []
  const written = useFormValue<string[] | undefined>('certifications') ?? []
  const setValues = useSetValues()
  const addPhotos = useAddPhotos()
  const { errors } = useForm()
  // Either kind answers the field's error.
  const answered = () => errors.getState().clear(['certifications'])
  const change = (patch: FormValues) => {
    setValues(patch)
    answered()
  }
  const { isPicking, pick } = usePickPhotos(operatorCertPermissionAdapter, (added) => {
    addPhotos(added)
    answered()
  })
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
      <Pressable
        testID="add-licence-photo"
        accessibilityRole="button"
        onPress={licences.pick}
        disabled={licences.isPicking}
        style={[look.drop, s.drop, error ? look.wrong : null]}
      >
        {licences.isPicking ? <ActivityIndicator color={Colors.primary} /> : <IconTile icon="cam" />}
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
          lead={<IconTile icon="badge" />}
          title={licence}
          onRemove={() => licences.removeWritten(licence)}
        />
      ))}
      <AddRow name="certifications" placeholder="مثال: رخصة قيادة ثقيلة" maxLength={FORM_CONTRACT.operators.fields.certifications.typedMaxLength!} onAdd={licences.write} />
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
      {lead}
      <Text style={s.title} numberOfLines={2}>
        {title}
      </Text>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`حذف ${title}`} onPress={onRemove} style={s.remove}>
        <FormIcon name="x" size={16} color={Colors.cardSecondary} />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  drop: { paddingVertical: Spacing.space4 },
  dropWord: { ...FormTypography.caption.regular, color: Colors.cardSecondary, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: Spacing.space2,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: Colors.homeEdge,
  },
  thumb: { width: 32, height: 32, borderRadius: 11 },
  title: { flex: 1, ...look.words, ...Typography.label.bold, color: Colors.cardTitle },
  remove: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
})
