import { StatusBar, StyleSheet, Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import { router, Stack } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppButton } from '../../../components/ui/AppButton'
import { GlassNavBar } from '../../../components/ui/GlassNavBar'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { getWizardContentPaddingTop } from '../../../utils/wizardHelpers'
import { Headline } from '../ui/Headline'

interface DraftPageProps {
  title: string
  image: ImageSource | number
  /** The form's steps, in order. */
  steps: readonly { name: string }[]
  /** The step it stopped at, counted from 1. */
  current: number
  /** When it last changed, as words; empty when not known. */
  savedLabel: string
  onResume: () => void
  onFresh: () => void
  onDiscard: () => void
}

/** The half written ad, waiting: carry on with it, start another, or throw it away. */
export function DraftPage(props: DraftPageProps) {
  const insets = useSafeAreaInsets()

  return (
    <View style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <GlassNavBar title="مسوداتك" paddingTop={insets.top} onBackPress={() => router.back()} />
      <View style={[s.page, { paddingTop: getWizardContentPaddingTop(insets.top) }]}>
        <Headline title="عندك إعلان ما خلص" sub="كمّله من نفس المكان" />
        <DraftCard {...props} />
      </View>
    </View>
  )
}

function DraftCard({ title, image, steps, current, savedLabel, onResume, onFresh, onDiscard }: DraftPageProps) {
  const stopped = `وقفت عند ${steps[current - 1]?.name ?? ''}`
  return (
    <View style={s.card} testID="draft-card">
      <View style={s.head}>
        <Image source={image} style={s.image} contentFit="cover" />
        <View style={s.words}>
          <Text style={s.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={s.meta}>{[stopped, savedLabel].filter(Boolean).join('، ')}</Text>
        </View>
      </View>
      <View style={s.progress} accessibilityLabel={`الخطوة ${current} من ${steps.length}`}>
        {steps.map((step, index) => (
          <View key={step.name} style={[s.segment, index < current - 1 && s.done, index === current - 1 && s.now]} />
        ))}
      </View>
      <AppButton testID="draft-resume" title="كمّل الإعلان" onPress={onResume} />
      <View style={s.row}>
        <AppButton testID="draft-fresh" title="جديد" variant="soft" icon="add" onPress={onFresh} style={s.fill} />
        <AppButton testID="draft-discard" title="احذف" variant="dangerSoft" icon="trash-outline" onPress={onDiscard} style={s.fill} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  page: { paddingHorizontal: Spacing.space3, gap: Spacing.space3 },
  card: {
    gap: Spacing.space4,
    padding: Spacing.space4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  image: { width: 88, height: 70, borderRadius: Radius.md, backgroundColor: Colors.paleMint },
  words: { flex: 1, gap: Spacing.space1 },
  title: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  meta: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
  progress: { flexDirection: 'row', gap: Spacing.space1 },
  segment: { flex: 1, height: 5, borderRadius: Radius.pill, backgroundColor: Colors.homeEdge },
  done: { backgroundColor: Colors.primaryStrong },
  now: { backgroundColor: Colors.primary },
  row: { flexDirection: 'row', gap: Spacing.space2 },
})
