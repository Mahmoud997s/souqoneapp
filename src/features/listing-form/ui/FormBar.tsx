import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import { look } from './look'

interface FormBarProps {
  title: string
  onBack: () => void
  /** What stands at the end, such as that the draft is kept. */
  end?: React.ReactNode
}

/** A form page's header: the way back, the title, and nothing behind them. */
export function FormBar({ title, onBack, end }: FormBarProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.bar, { paddingTop: insets.top + 2, minHeight: insets.top + 52 }]}>
      <Pressable
        testID="form-back"
        accessibilityRole="button"
        accessibilityLabel="رجوع"
        onPress={onBack}
        style={({ pressed }) => [s.back, pressed && s.backPressed]}
      >
        <FormIcon name="back" size={24} stroke={2.2} color={Colors.cardTitle} />
      </Pressable>
      <Text style={s.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {end}
    </View>
  )
}

/** Says that what is typed is kept as it is typed. */
export function SavedPill() {
  return (
    <View style={s.saved}>
      <View style={s.dot} />
      <Text style={s.savedWord}>تُحفظ تلقائياً</Text>
    </View>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1, paddingHorizontal: 10, paddingBottom: Spacing.space1 },
  back: { width: Spacing.touch, height: Spacing.touch, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  backPressed: { backgroundColor: Colors.cardMintSurface },
  title: { flex: 1, ...look.words, ...Typography.heading.heavy, color: Colors.cardTitle },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingStart: 10,
    paddingEnd: Spacing.space3,
    paddingVertical: 3,
    marginEnd: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.primary },
  savedWord: { ...FormTypography.caption.bold, color: Colors.cardSecondary },
})
