import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import type { FormStep, FormValues } from '../form/types'
import { FormButton } from '../ui/FormButton'
import { IconTile } from '../ui/FormCard'
import { look } from '../ui/look'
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
  onBack: () => void
  onOpen: (step: number) => void
  /** The button that shows the ad as people will see it. */
  previewLabel: string
  onPreview: () => void
  onRevert: () => void
  onSave: () => void
}

/** The edit's first page: the ad's sections, each opened alone, and one save for all of them. */
export function EditHub(props: EditHubProps) {
  const { title, ad, steps, changed, previewLabel, onBack, onOpen, onPreview } = props

  return (
    <FormPage title={title} onBack={onBack} scrollKey={0} footer={<Buttons {...props} />}>
      {() => (
        <View style={s.page}>
          <Hero ad={ad} />
          <Headline title="وش تبغى تعدّل؟" sub="افتح القسم اللي تبيه بس، والباقي يبقى مثل ما هو" />
          <View style={s.list}>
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
          </View>
          <FormButton testID="edit-preview" title={previewLabel} variant="plain" icon="eye" onPress={onPreview} />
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
        {ad.status ? (
          <View style={s.status}>
            <View style={s.liveDot} />
            <Text style={s.statusWord}>{ad.status}</Text>
          </View>
        ) : null}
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
      style={[s.row, number > 1 && s.rowLine]}
    >
      <IconTile icon={step.sectionIcon ?? step.icon} size={42} />
      <View style={s.words}>
        <View style={s.rowHead}>
          <Text style={s.rowTitle}>{step.title}</Text>
          {isChanged ? <Text style={s.changed}>معدّل</Text> : null}
        </View>
        <Text style={s.summary} numberOfLines={1}>
          {summary}
        </Text>
        {photos && photos.length > 0 ? <PhotoThumbs uris={photos} isSmall /> : null}
      </View>
      <FormIcon name="next" size={18} color={Colors.formIconRest} />
    </Pressable>
  )
}

function Buttons({ changed, isSubmitting, onRevert, onSave }: EditHubProps) {
  const count = changed.length
  return (
    <>
      {count > 0 && !isSubmitting ? (
        <FormButton testID="edit-revert" title="تراجع" variant="plain" icon="undo" onPress={onRevert} />
      ) : null}
      <FormButton
        testID="edit-save"
        title={count > 0 ? `حفظ التعديلات (${count})` : 'ما في تعديلات'}
        onPress={onSave}
        loading={isSubmitting}
        disabled={count === 0 || isSubmitting}
        grow
      />
    </>
  )
}

const s = StyleSheet.create({
  page: { gap: Spacing.space3 },
  hero: { ...look.card, flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, padding: Spacing.space3 },
  heroImage: { width: 104, height: 80, borderRadius: Radius.lg, backgroundColor: Colors.paleMint },
  words: { flex: 1 },
  status: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.formLiveBg,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.formLiveDot },
  statusWord: { ...FormTypography.caption.heavy, color: Colors.formLiveText },
  title: { ...look.words, ...FormTypography.value.heavy, color: Colors.cardTitle },
  price: { ...look.words, ...Typography.title.heavy, color: Colors.primaryStrong },
  list: { ...look.card, paddingVertical: Spacing.space1 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  rowTitle: { ...look.words, ...FormTypography.value.heavy, color: Colors.cardTitle },
  changed: {
    ...FormTypography.swatch.heavy,
    color: Colors.formChangedText,
    backgroundColor: Colors.formChangedBg,
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  summary: { ...look.meta },
})
