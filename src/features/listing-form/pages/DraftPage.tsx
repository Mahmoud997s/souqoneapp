import { StatusBar, StyleSheet, Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import { router, Stack } from 'expo-router'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { FormBar } from '../ui/FormBar'
import { FormButton } from '../ui/FormButton'
import { Headline } from '../ui/Headline'
import { look } from '../ui/look'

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
  return (
    <View style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <FormBar title="مسوداتك" onBack={() => router.back()} />
      <View style={s.page}>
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
          <Text style={s.meta}>{[stopped, savedLabel].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>
      <View style={s.progress} accessibilityLabel={`الخطوة ${current} من ${steps.length}`}>
        {steps.map((step, index) => (
          <View key={step.name} style={[s.segment, index < current - 1 && s.done, index === current - 1 && s.now]} />
        ))}
      </View>
      <FormButton testID="draft-resume" title="كمّل الإعلان" endIcon="chevron-back" onPress={onResume} />
      <View style={s.row}>
        <FormButton testID="draft-fresh" title="جديد" variant="plain" icon="add" onPress={onFresh} grow />
        <FormButton testID="draft-discard" title="احذف" variant="danger" icon="trash-outline" onPress={onDiscard} grow />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  page: { paddingHorizontal: 14, paddingTop: 6, gap: Spacing.space3 },
  card: { ...look.card, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  image: { width: 104, height: 80, borderRadius: Radius.lg, backgroundColor: Colors.paleMint },
  words: { flex: 1 },
  title: { ...look.words, ...Typography.lead.heavy, color: Colors.cardTitle },
  meta: { ...look.meta },
  progress: { flexDirection: 'row', gap: Spacing.space1 },
  segment: { flex: 1, height: 5, borderRadius: Radius.pill, backgroundColor: Colors.homeEdge },
  done: { backgroundColor: Colors.primaryStrong },
  now: { backgroundColor: Colors.homeBannerAction },
  row: { flexDirection: 'row', gap: 10 },
})
