import { type ComponentProps, forwardRef, useCallback, useRef, useState } from 'react'
import { Spacing } from '../../constants/spacing'
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import {
  NOTCHED_FIELD_HEIGHT,
  NOTCHED_HORIZONTAL_PADDING,
  NOTCHED_LABEL_TOP_OFFSET,
} from '../../constants/notchedField'
import { TopBarTokens } from '../../constants/topBarTokens'
import { Fonts, InputTypography, Typography } from '../../constants/typography'
import { TopBarGlassSurface } from './TopBarGlassSurface'
import { useWizardKeyboardScroll } from '../wizard/WizardKeyboardScrollView'

type IoniconName = ComponentProps<typeof Ionicons>['name']

export interface AppInputProps extends TextInputProps {
  label?: string
  /** A quiet word at the far end of the label's line, such as that the field must be filled. */
  labelNote?: string
  /** Opt-in notched label mode: places the label on the top border line (default keeps existing layout byte-for-byte). */
  labelStyle?: 'default' | 'notched'
  iconRight?: IoniconName
  iconLeft?: IoniconName
  onIconLeftPress?: () => void
  iconLeftAccessibilityLabel?: string
  error?: string
  ltr?: boolean
  size?: 'default' | 'sm'
  glass?: boolean
  /** A white box with a soft edge: `card` for a field on the page itself, `form` as the add and edit forms draw theirs. */
  surface?: 'card' | 'form'
  containerStyle?: StyleProp<ViewStyle>
  inputWrapStyle?: StyleProp<ViewStyle>
  /** A unit shown at the end, inside the box. */
  suffix?: string
}

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
/** Addendum F2: notched field horizontal inset (14pt), leading outline icon (20pt), 10pt internal gap -> 44pt start padding. */
const NOTCHED_LEADING_ICON_SIZE = 20
const NOTCHED_ICON_START_PADDING = 44

export function normalizeDigits(value: string): string {
  if (!value) return value
  return value.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
}

const NUMERIC_KEYBOARD_TYPES = ['numeric', 'phone-pad', 'number-pad', 'decimal-pad']

export const AppInput = forwardRef<React.ComponentRef<typeof TextInput>, AppInputProps>(
  (
    {
      label,
      labelNote,
      labelStyle = 'default',
      iconRight,
      iconLeft,
      onIconLeftPress,
      iconLeftAccessibilityLabel,
      error,
      style,
      ltr,
      size = 'default',
      glass = false,
      surface,
      containerStyle,
      inputWrapStyle,
      suffix,
      ...rest
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false)
    const focusedRef = useRef(false)
    const innerInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null)
    const wizardScroll = useWizardKeyboardScroll()
    const setMergedRef = useCallback(
      (node: React.ComponentRef<typeof TextInput> | null) => {
        innerInputRef.current = node
        if (typeof ref === 'function') {
          ref(node)
        } else if (ref) {
          ref.current = node
        }
      },
      [ref]
    )
    const isNotched = labelStyle === 'notched'
    const isForm = surface === 'form'
    const isSm = size === 'sm'
    const inputHeight = isNotched ? NOTCHED_FIELD_HEIGHT : isSm ? 38 : 44
    const isNumericField = Boolean(rest.keyboardType && NUMERIC_KEYBOARD_TYPES.includes(rest.keyboardType))

    const handleChangeText = (val: string) => {
      const processedVal = isNumericField ? normalizeDigits(val) : val
      rest.onChangeText?.(processedVal)
    }

    const fieldContent = (
      <View
        testID={isNotched && rest.testID ? `${rest.testID}-wrap` : undefined}
        style={[
          s.inputWrap,
          isNotched && s.inputWrapNotched,
          glass && s.inputWrapGlass,
          surface === 'card' && s.inputWrapCard,
          isForm && s.inputWrapForm,
          { minHeight: inputHeight, height: rest.multiline ? 'auto' : inputHeight },
          rest.multiline && { minHeight: 92, paddingVertical: Platform.OS === 'ios' ? 10 : 6 },
          focused && (glass ? s.inputFocusedGlass : isNotched ? s.inputFocusedNotched : s.inputFocused),
          focused && isForm && s.inputFocusedForm,
          rest.multiline && isForm && { paddingVertical: Spacing.space1 },
          error ? (isNotched ? s.inputErrorNotched : s.inputError) : null,
          rest.editable === false && { opacity: 0.6, backgroundColor: Colors.neutralBorder },
          inputWrapStyle,
        ]}
      >
        {glass ? (
          <TopBarGlassSurface
            testID={rest.testID ? `${rest.testID}-glass` : 'app-input-glass'}
            kind="ice-control"
            borderRadius={Radius.md}
          />
        ) : null}

        {/* Leading icon – physical RIGHT */}
        {iconRight ? (
          <View
            style={[
              s.iconRight,
              isNotched
                ? { height: inputHeight, width: NOTCHED_LEADING_ICON_SIZE, start: NOTCHED_HORIZONTAL_PADDING }
                : { height: inputHeight, width: isSm ? 30 : 34 },
            ]}
          >
            <Ionicons
              name={iconRight}
              size={isNotched ? NOTCHED_LEADING_ICON_SIZE : isSm ? 16 : 18}
              color={
                isNotched
                  ? error
                    ? Colors.error
                    : focused
                    ? Colors.primaryStrong
                    : Colors.textMuted
                  : Colors.textMuted
              }
            />
          </View>
        ) : null}

        <TextInput
          ref={setMergedRef}
          style={[
            s.input,
            isNotched
              ? {
                  ...InputTypography.body.regular,
                  minHeight: rest.multiline ? 76 : inputHeight - 4,
                  paddingVertical: rest.multiline
                    ? Platform.OS === 'ios'
                      ? 8
                      : 6
                    : Platform.OS === 'ios'
                    ? 6
                    : 2,
                  paddingHorizontal: NOTCHED_HORIZONTAL_PADDING,
                  textAlignVertical: rest.multiline ? 'top' : 'center',
                }
              : {
                  ...(isSm ? InputTypography.label.regular : InputTypography.body.regular),
                  minHeight: rest.multiline ? 76 : inputHeight - 4,
                  paddingVertical: rest.multiline
                    ? Platform.OS === 'ios'
                      ? 8
                      : 6
                    : Platform.OS === 'ios'
                    ? 8
                    : 4,
                  paddingHorizontal: isForm ? 14 : 12,
                  textAlignVertical: rest.multiline ? 'top' : 'center',
                },
            iconRight ? { paddingStart: isNotched ? NOTCHED_ICON_START_PADDING : isSm ? 36 : 42 } : null,
            iconLeft ? { paddingEnd: isNotched ? 46 : isSm ? 36 : 42 } : null,
            rest.keyboardType === 'numeric' ? { writingDirection: 'ltr' } : null,
            ltr ? { textAlign: 'left', writingDirection: 'ltr' } : null,
            isForm && s.inputForm,
            style,
          ]}
          placeholderTextColor={isForm ? Colors.formPlaceholder : Colors.placeholder}
          textAlign={ltr ? 'left' : 'right'}
          {...rest}
          onFocus={(e) => {
            focusedRef.current = true
            wizardScroll?.notifyInputFocus(innerInputRef.current)
            if (rest.onFocus) {
              rest.onFocus(e)
            } else {
              setFocused(true)
            }
          }}
          onBlur={(e) => {
            focusedRef.current = false
            if (rest.onBlur) {
              rest.onBlur(e)
            } else {
              setFocused(false)
            }
          }}
          onContentSizeChange={(e) => {
            if (focusedRef.current && rest.multiline) {
              wizardScroll?.notifyInputFocus(innerInputRef.current)
            }
            rest.onContentSizeChange?.(e)
          }}
          onChangeText={handleChangeText}
        />

        {suffix ? <Text style={s.suffix}>{suffix}</Text> : null}

        {/* Trailing icon – physical LEFT */}
        {iconLeft ? (
          onIconLeftPress ? (
            <TouchableOpacity
              style={[
                s.iconLeft,
                isNotched
                  ? { height: inputHeight, minWidth: Spacing.touch, end: Spacing.space1 }
                  : { height: inputHeight, width: isSm ? 32 : 38 },
              ]}
              onPress={onIconLeftPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={iconLeftAccessibilityLabel}
            >
              <Ionicons name={iconLeft} size={isSm ? 17 : 19} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : (
            <View style={[s.iconLeft, { height: inputHeight, width: isSm ? 32 : 38 }]}>
              <Ionicons name={iconLeft} size={isSm ? 17 : 19} color={Colors.textMuted} />
            </View>
          )
        ) : null}
      </View>
    )

    return (
      <View style={[s.container, isNotched && s.containerNotched, containerStyle]}>
        {!isNotched && label ? (
          <View style={s.labelRow}>
            <Text style={s.label} maxFontSizeMultiplier={rest.maxFontSizeMultiplier}>
              {label}
            </Text>
            {labelNote ? (
              <Text style={s.labelNote} maxFontSizeMultiplier={rest.maxFontSizeMultiplier}>
                {labelNote}
              </Text>
            ) : null}
          </View>
        ) : null}

        {isNotched ? (
          <View style={s.notchedWrap}>
            {fieldContent}
            {label ? (
              <Text
                pointerEvents="none"
                testID={rest.testID ? `${rest.testID}-notched-label` : 'app-input-notched-label'}
                maxFontSizeMultiplier={rest.maxFontSizeMultiplier ?? 1.3}
                style={[
                  s.notchedLabel,
                  error ? s.notchedLabelError : null,
                ]}
              >
                {label}
              </Text>
            ) : null}
          </View>
        ) : (
          fieldContent
        )}

        {error ? (
          <Text
            style={isNotched ? s.errorTxtNotched : s.errorTxt}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={rest.maxFontSizeMultiplier}
            testID={rest.testID ? `${rest.testID}-error` : undefined}
          >
            {error}
          </Text>
        ) : null}
      </View>
    )
  }
)

AppInput.displayName = 'AppInput'

const s = StyleSheet.create({
  container: { gap: 5, width: '100%' },
  containerNotched: { gap: Spacing.space1 },
  notchedWrap: {
    position: 'relative',
    width: '100%',
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  label: {
    ...Typography.small.bold,
    color: Colors.text,
    flexShrink: 1,
    writingDirection: 'rtl',
    marginBottom: 1,
  },
  labelNote: { ...Typography.tiny.regular, color: Colors.cardSecondary, writingDirection: 'rtl' },
  notchedLabel: {
    ...RTLText,
    position: 'absolute',
    top: NOTCHED_LABEL_TOP_OFFSET,
    start: Spacing.space3,
    zIndex: 2,
    paddingHorizontal: Spacing.space1,
    backgroundColor: Colors.page,
    ...Typography.small.bold,
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  notchedLabelError: {
    color: Colors.error,
  },
  inputWrap: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  // The field and its label wear the page's colour, so the label cuts the top edge cleanly.
  inputWrapNotched: {
    backgroundColor: Colors.page,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
  },
  inputWrapCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.homeEdge,
  },
  inputWrapForm: {
    backgroundColor: Colors.surface,
    borderColor: Colors.homeEdge,
    borderWidth: 1.3,
    borderRadius: 15,
  },
  inputFocusedForm: { boxShadow: `0px 0px 0px 4px ${Colors.primarySoft12}` },
  inputForm: { color: Colors.cardTitle },
  inputWrapGlass: {
    overflow: 'hidden',
    backgroundColor: Colors.transparent,
    borderColor: TopBarTokens.buttonBorderColor,
  },
  inputFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  inputFocusedNotched: {
    borderColor: Colors.primary,
  },
  inputFocusedGlass: {
    borderColor: Colors.primary,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  inputErrorNotched: {
    borderColor: Colors.error,
  },
  iconRight: {
    position: 'absolute',
    start: Spacing.space3,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    position: 'absolute',
    end: Spacing.space3,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: Fonts.regular,
    color: Colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  suffix: { ...Typography.label.bold, color: Colors.cardSecondary, paddingEnd: 14 },
  errorTxt: {
    ...Typography.small.bold,
    color: Colors.error,
    writingDirection: 'rtl',
    marginTop: 2,
    marginStart: 2,
  },
  errorTxtNotched: {
    ...RTLText,
    ...Typography.small.bold,
    color: Colors.error,
    textAlign: 'left',
    marginTop: 2,
    marginStart: 2,
  },
})
