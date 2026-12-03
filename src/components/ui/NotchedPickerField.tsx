import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { Typography, lineHeightFor } from '../../constants/typography'
import {
  NOTCHED_FIELD_HEIGHT,
  NOTCHED_HORIZONTAL_PADDING,
  NOTCHED_LABEL_TOP_OFFSET,
} from '../../constants/notchedField'

const NOTCHED_CHEVRON_SIZE = 16
const NOTCHED_MAX_FONT_MULTIPLIER = 1.3

export interface NotchedPickerFieldProps {
  testID: string
  label: string
  displayLabel: string
  hasValue: boolean
  isLoading: boolean
  isDisabled?: boolean
  error?: string
  onPress: () => void
  wrapperStyle?: StyleProp<ViewStyle>
}

export function NotchedPickerField({
  testID,
  label,
  displayLabel,
  hasValue,
  isLoading,
  isDisabled = false,
  error,
  onPress,
  wrapperStyle,
}: NotchedPickerFieldProps) {
  return (
    <View style={[s.notchedFieldWrapper, wrapperStyle]}>
      <View style={s.notchedWrap}>
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            s.notchedBox,
            error ? s.notchedBoxError : null,
            isDisabled ? s.notchedBoxDisabled : null,
            pressed ? s.notchedBoxPressed : null,
          ]}
          onPress={onPress}
        >
          <Text
            style={[s.notchedValue, !hasValue && s.notchedPlaceholder]}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
          >
            {displayLabel}
          </Text>
          <View style={s.notchedChevronWrap}>
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons
                name="chevron-down"
                size={NOTCHED_CHEVRON_SIZE}
                color={error ? Colors.error : Colors.textMuted}
              />
            )}
          </View>
        </Pressable>
        <Text
          pointerEvents="none"
          testID={`${testID}-notched-label`}
          maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
          style={[
            s.notchedLabel,
            isDisabled ? s.notchedLabelDisabled : null,
            error ? s.notchedLabelError : null,
          ]}
        >
          {label}
        </Text>
      </View>
      {error ? (
        <Text
          testID={`${testID}-error`}
          style={s.notchedErrorTxt}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  notchedFieldWrapper: {
    gap: Spacing.space1,
    width: '100%',
  },
  notchedWrap: {
    position: 'relative',
    width: '100%',
  },
  notchedBox: {
    height: NOTCHED_FIELD_HEIGHT,
    minHeight: NOTCHED_FIELD_HEIGHT,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: NOTCHED_HORIZONTAL_PADDING,
    opacity: 1,
  },
  notchedBoxError: {
    borderColor: Colors.error,
  },
  notchedBoxDisabled: {
    opacity: 0.6,
    backgroundColor: Colors.neutralBorder,
  },
  notchedBoxPressed: {
    opacity: 0.7,
  },
  notchedLabel: {
    ...RTLText,
    position: 'absolute',
    top: NOTCHED_LABEL_TOP_OFFSET,
    start: Spacing.space3,
    zIndex: 2,
    paddingHorizontal: Spacing.space1,
    backgroundColor: Colors.surfaceAlt,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  notchedLabelDisabled: {
    backgroundColor: Colors.neutralBorder,
  },
  notchedLabelError: {
    color: Colors.error,
  },
  notchedValue: {
    ...RTLText,
    flex: 1,
    minWidth: 0,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  notchedPlaceholder: {
    color: Colors.placeholder,
  },
  notchedChevronWrap: {
    marginStart: Spacing.space1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notchedErrorTxt: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
    textAlign: 'left',
    marginTop: 2,
    marginStart: 2,
  },
})
