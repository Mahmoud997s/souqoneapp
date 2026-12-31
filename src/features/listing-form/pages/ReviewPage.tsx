import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Spacing } from '../../../constants/spacing'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { specRows } from '../form/specRows'
import type { FormStep, FormValues } from '../form/types'
import { FormCard } from '../ui/FormCard'
import { Headline } from '../ui/Headline'
import { look } from '../ui/look'
import { PhotoThumbs } from '../ui/PhotoThumbs'
import { PreviewCard } from '../ui/PreviewCard'
import { SpecGrid } from '../ui/SpecGrid'

interface ReviewPageProps {
  item: UnifiedCardItem
  steps: readonly FormStep[]
  values: FormValues
  photos: readonly string[]
  onEdit: (step: number) => void
}

/** The last step before publishing: the ad as people will see it, then each section as filled. */
export function ReviewPage({ item, steps, values, photos, onEdit }: ReviewPageProps) {
  return (
    <View style={s.page}>
      <Headline title="شكلها جاهز، راجع وانشر" sub="هكذا بيطلع إعلانك للناس" />
      <PreviewCard item={item} />
      <Text style={s.label} accessibilityRole="header">
        التفاصيل
      </Text>
      {steps.map((step, index) => (
        <FormCard
          key={step.title}
          id={`review-${index + 1}`}
          icon={step.sectionIcon ?? step.icon}
          title={step.isPhotos ? `${step.title} (${photos.length})` : step.title}
          action={<EditLink number={index + 1} onPress={onEdit} />}
        >
          {step.isPhotos ? <Photos uris={photos} /> : <SpecGrid rows={specRows(step, values)} />}
        </FormCard>
      ))}
    </View>
  )
}

function EditLink({ number, onPress }: { number: number; onPress: (step: number) => void }) {
  return (
    <Pressable testID={`review-edit-${number}`} accessibilityRole="button" onPress={() => onPress(number)} style={s.edit}>
      <Ionicons name="pencil" size={14} color={Colors.primaryStrong} />
      <Text style={s.editWord}>تعديل</Text>
    </Pressable>
  )
}

function Photos({ uris }: { uris: readonly string[] }) {
  return uris.length > 0 ? <PhotoThumbs uris={uris} size={64} /> : <Text style={s.none}>بدون صور</Text>
}

const s = StyleSheet.create({
  page: { gap: Spacing.space3 },
  label: { ...look.words, ...Typography.title.heavy, color: Colors.cardTitle, paddingHorizontal: Spacing.space1, paddingTop: 6 },
  edit: { minHeight: Spacing.touch, flexDirection: 'row', alignItems: 'center', gap: Spacing.space1, marginVertical: -Spacing.space2 },
  editWord: { ...Typography.label.heavy, color: Colors.primaryStrong },
  none: { ...look.meta },
})
