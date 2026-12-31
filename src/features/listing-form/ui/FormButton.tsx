import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'
import { mainShadow } from './look'

type Variant = 'main' | 'plain' | 'mint' | 'danger'

interface FormButtonProps {
  title: string
  onPress: () => void
  variant?: Variant
  /** Before the words. */
  icon?: IconName
  /** After the words. */
  endIcon?: IconName
  loading?: boolean
  disabled?: boolean
  /** Takes the room left beside the other buttons. */
  grow?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

const INK: Record<Variant, string> = {
  main: Colors.white,
  plain: Colors.cardTitle,
  mint: Colors.primaryStrong,
  danger: Colors.dangerDeep,
}

/** The buttons of the add and edit forms. */
export function FormButton(props: FormButtonProps) {
  const { title, onPress, variant = 'main', icon, endIcon, loading, disabled, grow, style, testID } = props
  const isOff = Boolean(disabled && !loading)
  const ink = isOff ? Colors.slateSecondary : INK[variant]
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[variant], grow && s.grow, isOff && s.off, pressed && s.pressed, style]}
    >
      {loading ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {icon ? <FormIcon name={icon} size={18} stroke={2.4} color={ink} /> : null}
          <Text style={[s.word, { color: ink }]} numberOfLines={1}>
            {title}
          </Text>
          {endIcon ? <FormIcon name={endIcon} size={18} stroke={2.4} color={ink} /> : null}
        </>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    paddingHorizontal: 18,
    borderRadius: 17,
  },
  main: { backgroundColor: Colors.primaryStrong, ...mainShadow },
  plain: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.homeEdge },
  mint: { backgroundColor: Colors.cardMintSurface },
  danger: { backgroundColor: Colors.dangerBg },
  grow: { flex: 1 },
  off: { backgroundColor: Colors.slateBorder, boxShadow: 'none' },
  pressed: { transform: [{ scale: 0.97 }] },
  word: { ...Typography.lead.heavy, textAlign: 'center', writingDirection: 'rtl' },
})
