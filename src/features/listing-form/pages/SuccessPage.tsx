import { useEffect } from 'react'
import { BackHandler, ScrollView, StatusBar, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Stack } from 'expo-router'
import { FormIcon } from '../../../components/ui/FormIcon'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormButton } from '../ui/FormButton'
import { Headline } from '../ui/Headline'
import { liftShadow } from '../ui/look'

interface Action {
  label: string
  onPress: () => void
}

interface SuccessPageProps {
  /** The section's banner, over the mark. */
  art: number
  title: string
  subtitle: string
  view: Action
  /** Back to an empty form for another ad. */
  another?: Action
  leave: Action
}

/** What stands once the ad is published or its changes saved. */
export function SuccessPage({ art, title, subtitle, view, another, leave }: SuccessPageProps) {
  const insets = useSafeAreaInsets()

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      leave.onPress()
      return true
    })
    return () => listener.remove()
  }, [leave])

  return (
    <View testID="publish-success-view" style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingTop: insets.top + Spacing.space3, paddingBottom: insets.bottom + Spacing.space6 }]}>
        <View style={s.artBox}>
          <Image source={art} style={s.art} contentFit="cover" />
        </View>
        <View style={s.mark} testID="publish-success-icon">
          <FormIcon name="check" size={38} stroke={3} color={Colors.white} />
        </View>
        <Headline title={title} sub={subtitle} isCentred />
        <View style={s.buttons}>
          <FormButton testID="publish-success-primary-btn" title={view.label} onPress={view.onPress} />
          {another ? (
            <FormButton testID="publish-success-secondary-btn" title={another.label} variant="mint" onPress={another.onPress} />
          ) : null}
          <FormButton
            testID={another ? 'publish-success-tertiary-btn' : 'publish-success-secondary-btn'}
            title={leave.label}
            variant="plain"
            onPress={leave.onPress}
          />
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 14 },
  artBox: { borderRadius: 24, ...liftShadow },
  art: { width: '100%', aspectRatio: 1194 / 512, borderRadius: 24 },
  mark: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    borderRadius: 38,
    // The prototype lifts it by 34 and its column puts 12 above it.
    marginTop: -22,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryStrong,
    boxShadow: `0px 0px 0px 10px ${Colors.cardMintSurface}, 0px 10px 24px ${Colors.formGlow}`,
  },
  buttons: { gap: Spacing.space2, marginTop: Spacing.space5 },
})
