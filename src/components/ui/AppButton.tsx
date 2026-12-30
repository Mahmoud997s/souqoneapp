import { ReactNode } from 'react'
import { Spacing } from '../../constants/spacing'
import { Shadows, createShadow } from '../../constants/shadows'
import {
  Text,
  View,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Gradients } from '../../constants/gradients'
import { TopBarTokens } from '../../constants/topBarTokens'
import { Typography } from '../../constants/typography'
import { TopBarGlassSurface } from './TopBarGlassSurface'

/** `soft` and `dangerSoft` are the quiet white buttons of a page: their icon comes before the words. */
type Variant = 'primary' | 'danger' | 'outline' | 'soft' | 'dangerSoft' | 'ghost' | 'glass'

interface AppButtonProps {
  title: string
  onPress?: () => void
  variant?: Variant
  size?: 'default' | 'sm'
  icon?: React.ComponentProps<typeof Ionicons>['name']
  /** A primary button draws its icon after the words unless this is set. */
  iconFirst?: boolean
  loading?: boolean
  disabled?: boolean
  /** Renders the button visually dimmed with `accessibilityState.disabled = true` while keeping `onPress` active for validation feedback. */
  visuallyDisabled?: boolean
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<import('react-native').TextStyle>
  children?: ReactNode
  testID?: string
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'default',
  icon,
  iconFirst,
  loading,
  disabled,
  visuallyDisabled,
  style,
  textStyle,
  testID,
}: AppButtonProps) {
  const height = size === 'sm' ? 38 : 46

  if (variant === 'primary') {
    const isDimmed = Boolean(visuallyDisabled && !loading)
    const isNativeDisabled = Boolean(loading || disabled)
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={isNativeDisabled ? true : undefined}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: Boolean(isNativeDisabled || visuallyDisabled) }}
        style={({ pressed }) => [
          isDimmed ? s.wrapDimmed : s.wrap,
          pressed && !isNativeDisabled ? (isDimmed ? s.pressedDimmed : s.pressedPrimary) : null,
          style,
        ]}
      >
        {isDimmed ? (
          <View style={[s.primaryDimmed, { height }]}>
            <Text style={[s.primaryDimmedTxt, textStyle]}>{title}</Text>
            {icon ? (
              <Ionicons name={icon} size={18} color={Colors.slateText} />
            ) : null}
          </View>
        ) : (
          <LinearGradient
            colors={Gradients.button}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[s.gradient, { height }]}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                {icon && iconFirst ? <Ionicons name={icon} size={18} color={Colors.white} /> : null}
                <Text style={[s.primaryTxt, textStyle]}>{title}</Text>
                {icon && !iconFirst ? <Ionicons name={icon} size={18} color={Colors.white} /> : null}
              </>
            )}
          </LinearGradient>
        )}
      </Pressable>
    )
  }

  if (variant === 'danger') {
    const isDisabled = Boolean(loading || disabled)
    return (
      <TouchableOpacity
        testID={testID}
        onPress={onPress}
        activeOpacity={0.85}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        style={[s.dangerBtn, { height }, disabled && !loading && s.dangerOff, style]}
      >
        {loading ? (
          <ActivityIndicator color={Colors.white} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={Colors.white} /> : null}
            <Text style={[s.primaryTxt, textStyle]}>{title}</Text>
          </>
        )}
      </TouchableOpacity>
    )
  }

  if (variant === 'outline') {
    return (
      <TouchableOpacity
        testID={testID}
        onPress={onPress}
        activeOpacity={0.8}
        disabled={loading || disabled}
        style={[s.outlineBtn, { height }, style]}
      >
        {loading ? (
          <ActivityIndicator color={Colors.primary} />
        ) : (
          <>
            <Text style={[s.outlineTxt, textStyle]}>{title}</Text>
            {icon ? (
              <Ionicons name={icon} size={18} color={Colors.text} />
            ) : null}
          </>
        )}
      </TouchableOpacity>
    )
  }

  if (variant === 'soft' || variant === 'dangerSoft') {
    const isDanger = variant === 'dangerSoft'
    const isSmall = size === 'sm'
    return (
      <TouchableOpacity
        testID={testID}
        onPress={onPress}
        activeOpacity={0.8}
        disabled={loading || disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: Boolean(loading || disabled) }}
        style={[s.softBtn, isDanger && s.dangerSoftBtn, { height }, style]}
      >
        {loading ? (
          <ActivityIndicator color={isDanger ? Colors.error : Colors.primaryStrong} />
        ) : (
          <>
            {icon ? (
              <Ionicons name={icon} size={isSmall ? 14 : 16} color={isDanger ? Colors.error : Colors.primaryStrong} />
            ) : null}
            <Text style={[s.softTxt, isSmall && s.softTxtSmall, isDanger && s.dangerSoftTxt, textStyle]}>{title}</Text>
          </>
        )}
      </TouchableOpacity>
    )
  }

  if (variant === 'glass') {
    return (
      <TouchableOpacity
        testID={testID}
        onPress={onPress}
        activeOpacity={0.8}
        disabled={loading || disabled}
        style={[s.glassBtn, { height }, style]}
      >
        <TopBarGlassSurface
          testID={testID ? `${testID}-glass` : 'app-button-glass'}
          kind="ice-control"
          borderRadius={Radius.md}
        />
        {loading ? (
          <ActivityIndicator color={Colors.primary} />
        ) : (
          <>
            <Text style={[s.glassTxt, textStyle]}>{title}</Text>
            {icon ? (
              <Ionicons name={icon} size={18} color={TopBarTokens.legacyNavIconColor} />
            ) : null}
          </>
        )}
      </TouchableOpacity>
    )
  }

  // ghost
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={loading || disabled}
      style={[s.ghostBtn, style]}
    >
      <Text style={[s.ghostTxt, textStyle]}>{title}</Text>
      {icon ? (
        <Ionicons name={icon} size={18} color={Colors.primary} />
      ) : null}
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  wrap: {
    borderRadius: Radius.md,
    ...createShadow({ color: Colors.primary, offsetY: 2, opacity: 0.08, radius: 6, elevation: 1.5 }),
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  primaryTxt: {
    ...Typography.lead.bold,
    color: Colors.white,
    writingDirection: 'rtl',
  },
  wrapDimmed: {
    borderRadius: Radius.md,
  },
  pressedPrimary: {
    opacity: 0.9,
  },
  pressedDimmed: {
    opacity: 0.95,
  },
  primaryDimmed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    borderRadius: Radius.md,
    backgroundColor: Colors.slateBorder,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  primaryDimmedTxt: {
    ...Typography.lead.bold,
    color: Colors.slateText,
    writingDirection: 'rtl',
  },
  dangerBtn: {
    borderRadius: Radius.md,
    backgroundColor: Colors.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  dangerOff: {
    opacity: 0.45,
  },
  outlineBtn: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  outlineTxt: {
    ...Typography.lead.bold,
    color: Colors.text,
    writingDirection: 'rtl',
  },
  softBtn: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  dangerSoftBtn: {
    borderColor: Colors.errorBorder40,
  },
  softTxt: {
    ...Typography.lead.bold,
    color: Colors.cardTitle,
    writingDirection: 'rtl',
  },
  softTxtSmall: {
    ...Typography.label.bold,
  },
  dangerSoftTxt: {
    color: Colors.error,
  },
  glassBtn: {
    overflow: 'hidden',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: TopBarTokens.buttonBorderColor,
    backgroundColor: Colors.transparent,
    paddingHorizontal: Spacing.space3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  glassTxt: {
    ...Typography.body.regular,
    color: Colors.text,
    writingDirection: 'rtl',
  },
  ghostBtn: {
    height: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space1,
  },
  ghostTxt: {
    ...Typography.body.bold,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
})
