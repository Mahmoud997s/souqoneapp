import { Cairo_400Regular } from '@expo-google-fonts/cairo/400Regular'
import { Cairo_700Bold } from '@expo-google-fonts/cairo/700Bold'
import { Cairo_800ExtraBold } from '@expo-google-fonts/cairo/800ExtraBold'

/** The font of the whole app, loaded once before the first page. */
export const APP_FONTS = { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold }

type FontFamily = keyof typeof APP_FONTS

/** For a style that only changes the weight of another. */
export const Fonts = {
  regular: 'Cairo_400Regular',
  bold: 'Cairo_700Bold',
  heavy: 'Cairo_800ExtraBold',
} as const satisfies Record<string, FontFamily>

type Weight = keyof typeof Fonts

const SIZES = {
  micro: 10,
  tiny: 11,
  small: 12,
  label: 13,
  body: 14,
  lead: 15,
  title: 16,
  heading: 18,
  large: 20,
  headline: 24,
  display: 28,
} as const

type Size = keyof typeof SIZES

/**
 * The app's words in Cairo go up to 1.12 of their size over the line and 0.48 under it. A line shorter than the font's own (1.87)
 * loses room over the words on iOS, and on both sides on Android: from 1.7 on, nothing of them is cut on either.
 */
const LINE = 1.7

interface InputTextStyle {
  fontFamily: FontFamily
  fontSize: number
}
export interface TextTypography extends InputTextStyle {
  lineHeight: number
}

function everySize<Style>(style: (fontFamily: FontFamily, fontSize: number) => Style) {
  const weights = (size: Size): Record<Weight, Style> => ({
    regular: style(Fonts.regular, SIZES[size]),
    bold: style(Fonts.bold, SIZES[size]),
    heavy: style(Fonts.heavy, SIZES[size]),
  })
  return {
    micro: weights('micro'),
    tiny: weights('tiny'),
    small: weights('small'),
    label: weights('label'),
    body: weights('body'),
    lead: weights('lead'),
    title: weights('title'),
    heading: weights('heading'),
    large: weights('large'),
    headline: weights('headline'),
    display: weights('display'),
  }
}

/** Every text style of the app: a size, then a weight. */
export const Typography = everySize<TextTypography>((fontFamily, fontSize) => ({
  fontFamily,
  fontSize,
  lineHeight: Math.ceil(fontSize * LINE),
}))

const formSize = (fontSize: number) => {
  const style = (fontFamily: FontFamily): TextTypography => ({ fontFamily, fontSize, lineHeight: Math.ceil(fontSize * LINE) })
  return { regular: style(Fonts.regular), bold: style(Fonts.bold), heavy: style(Fonts.heavy) }
}

/** The sizes of the add and edit forms' prototype that the scale above does not have. */
export const FormTypography = {
  /** The word under a colour. */
  swatch: formSize(10.5),
  /** A quiet word beside a label or under a title. */
  caption: formSize(11.5),
  brand: formSize(12.5),
  /** A year, and the words of the upload box. */
  choice: formSize(13.5),
  /** What was chosen in a row. */
  value: formSize(14.5),
  card: formSize(15.5),
  section: formSize(17),
  sheet: formSize(19),
  headline: formSize(23),
} as const

/** The same for a text field. It takes no line height: iOS then puts what is typed off the middle of the field. */
export const InputTypography = everySize<InputTextStyle>((fontFamily, fontSize) => ({ fontFamily, fontSize }))

/** The price as it is typed, as large as the ad shows it: alone, or one of two side by side. */
export const PRICE_INPUT = {
  alone: { fontFamily: Fonts.heavy, fontSize: 38 },
  paired: { fontFamily: Fonts.heavy, fontSize: 26 },
} as const satisfies Record<string, InputTextStyle>

/** A reaction in the chat. The phone draws it with its own emoji font. */
export const EMOJI_TEXT = { fontSize: 32 } as const
