import fs from 'node:fs'
import path from 'node:path'
import { APP_FONTS, Fonts, InputTypography, Typography } from '../typography'

const FILES = path.resolve(__dirname, '../../../node_modules/@expo-google-fonts/cairo')

/** The font's own ascent and descent, in parts of its size, read from the file that the app loads. */
function drawnRoom(family: string) {
  const folder = family.replace('Cairo_', '')
  const file = fs.readFileSync(path.join(FILES, folder, `${family}.ttf`))
  const tables = new Map(
    Array.from({ length: file.readUInt16BE(4) }, (_, i) => 12 + i * 16).map((at) => [file.toString('latin1', at, at + 4), file.readUInt32BE(at + 8)]),
  )
  const unitsPerEm = file.readUInt16BE((tables.get('head') ?? 0) + 18)
  const hhea = tables.get('hhea') ?? 0
  return { ascent: file.readInt16BE(hhea + 4) / unitsPerEm, descent: -file.readInt16BE(hhea + 6) / unitsPerEm }
}

/**
 * The furthest that the app's own words go over and under their line, in parts of the size, measured on every Arabic text in it.
 * Only the marks of «جارٍ» in bold go lower, by a fifth of a point.
 */
const INK = { above: 1.115, below: 0.484 }

const styles = Object.entries(Typography).flatMap(([size, weights]) =>
  Object.entries(weights).map(([weight, style]) => ({ name: `${size}.${weight}`, ...style })),
)

describe('the text styles of the app', () => {
  it('loads each weight that a style can ask for, and no other', () => {
    expect(Object.keys(APP_FONTS).sort()).toEqual(Object.values(Fonts).sort())
    expect(new Set(styles.map(({ fontFamily }) => fontFamily))).toEqual(new Set(Object.values(Fonts)))
  })

  it.each(styles)('$name cuts nothing off a word on an iPhone, which keeps the room under the line and takes the rest over it', ({ fontFamily, fontSize, lineHeight }) => {
    const { descent } = drawnRoom(fontFamily)
    expect(descent).toBeGreaterThanOrEqual(INK.below)
    expect(lineHeight / fontSize - descent).toBeGreaterThanOrEqual(INK.above)
  })

  it.each(styles)('$name cuts nothing off a word on Android, which takes the same from both sides', ({ fontFamily, fontSize, lineHeight }) => {
    const { ascent, descent } = drawnRoom(fontFamily)
    const taken = (ascent + descent - lineHeight / fontSize) / 2
    expect(ascent - taken).toBeGreaterThanOrEqual(INK.above)
    expect(descent - taken).toBeGreaterThanOrEqual(INK.below)
  })

  it('has no text under 10', () => {
    expect(Math.min(...styles.map(({ fontSize }) => fontSize))).toBe(10)
  })

  it('gives a text field the same fonts and sizes, and no line height', () => {
    const { lineHeight: _, ...field } = Typography.body.regular
    expect(InputTypography.body.regular).toEqual(field)
  })
})
