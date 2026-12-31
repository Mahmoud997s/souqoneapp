import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { AppButton } from '../../../components/ui/AppButton'
import { ListCard } from '../../../components/ui/ListCard'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { FormStep, FormValues } from '../form/types'
import { Headline } from '../ui/Headline'
import { PhotoThumbs } from '../ui/PhotoThumbs'
import { FormPage } from './FormPage'

export interface EditedAd {
  title: string
  status: string
  priceLabel: string
  image: ImageSource | number
}

interface EditHubProps {
  title: string
  ad: EditedAd
  steps: readonly FormStep[]
  values: FormValues
  photos: readonly string[]
  /** The steps, counted from 1, that differ from the ad as it opened. */
  changed: readonly number[]
  isSubmitting: boolean
  progress?: string
  onBack: () => void
  onOpen: (step: number) => void
  onPreview: () => void
  onRevert: () => void
  onSave: () => void
}

/** The edit's first page: the ad's sections, each opened alone, and one save for all of them. */
export function EditHub(props: EditHubProps) {
  const { title, ad, steps, changed, progress, onBack, onOpen, onPreview } = props

  return (
    <FormPage title={title} onBack={onBack} scrollKey={0} progress={progress} footer={<Buttons {...props} />}>
      {() => (
        <View style={s.page}>
          <Hero ad={ad} />
          <Headline title="وش تبغى تعدّل؟" sub="افتح القسم اللي تبيه بس، والباقي يبقى مثل ما هو" />
          <ListCard>
            {steps.map((step, index) => (
              <SectionRow
                key={step.title}
                number={index + 1}
                step={step}
                values={props.values}
                photos={step.isPhotos ? props.photos : undefined}
                isChanged={changed.includes(index + 1)}
                onOpen={onOpen}
              />
            ))}
          </ListCard>
          <AppButton testID="edit-preview" title="شوف شكل الإعلان" variant="soft" icon="eye-outline" onPress={onPreview} />
        </View>
      )}
    </FormPage>
  )
}

function Hero({ ad }: { ad: EditedAd }) {
  return (
    <View style={s.hero}>
      <Image source={ad.image} style={s.heroImage} contentFit="cover" />
      <View style={s.words}>
        {ad.status ? <Text style={s.status}>{ad.status}</Text> : null}
        <Text style={s.title} numberOfLines={1}>
          {ad.title}
        </Text>
        <Text style={s.price}>{ad.priceLabel}</Text>
      </View>
    </View>
  )
}

interface SectionRowProps {
  number: number
  step: FormStep
  values: FormValues
  photos?: readonly string[]
  isChanged: boolean
  onOpen: (step: number) => void
}

function SectionRow({ number, step, values, photos, isChanged, onOpen }: SectionRowProps) {
  const summary = step.summary(values)
  return (
    <Pressable
      testID={`edit-section-${number}`}
      accessibilityRole="button"
      accessibilityLabel={[step.title, isChanged ? 'معدّل' : '', summary].filter(Boolean).join('، ')}
      onPress={() => onOpen(number)}
      style={s.row}
    >
      <View style={s.icon}>
        <Ionicons name={step.icon} size={20} color={Colors.primaryStrong} />
      </View>
      <View style={s.words}>
        <View style={s.rowHead}>
          <Text style={s.rowTitle}>{step.title}</Text>
          {isChanged ? <Text style={s.changed}>معدّل</Text> : null}
        </View>
        <Text style={s.summary} numberOfLines={2}>
          {summary}
        </Text>
        {photos && photos.length > 0 ? <PhotoThumbs uris={photos} size={36} /> : null}
      </View>
      <Ionicons name="chevron-back" size={18} color={Colors.textMuted} />
    </Pressable>
  )
}

function Buttons({ changed, isSubmitting, onRevert, onSave }: EditHubProps) {
  const count = changed.length
  return (
    <>
      {count > 0 && !isSubmitting ? (
        <AppButton testID="edit-revert" title="تراجع" variant="glass" size="sm" onPress={onRevert} style={s.revert} />
      ) : null}
      <View style={s.fill}>
        <AppButton
          testID="edit-save"
          title={count > 0 ? `حفظ التعديلات (${count})` : 'ما في تعديلات'}
          size="sm"
          onPress={onSave}
          loading={isSubmitting}
          disabled={count === 0 || isSubmitting}
        />
      </View>
    </>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  revert: { minWidth: Spacing.touch * 2 },
  page: { gap: Spacing.space3 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    padding: Spacing.space3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  heroImage: { width: 88, height: 70, borderRadius: Radius.md, backgroundColor: Colors.paleMint },
  words: { flex: 1, gap: Spacing.space1 },
  status: {
    ...Typography.tiny.bold,
    alignSelf: 'flex-start',
    color: Colors.primaryStrong,
    backgroundColor: Colors.paleMint,
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  title: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  price: { ...Typography.lead.heavy, color: Colors.primaryStrong, textAlign: 'left', writingDirection: 'rtl' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, paddingVertical: Spacing.space3 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
  },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  rowTitle: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  changed: {
    ...Typography.tiny.bold,
    color: Colors.primaryStrong,
    backgroundColor: Colors.paleMint,
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  summary: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
