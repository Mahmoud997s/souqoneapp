/**
 * Every page and every sheet has one colour behind it, Colors.page. The navigators paint it, so a page sets no background.
 * A sheet, and a page shown outside the navigators, takes the token.
 */
import ts from 'typescript'
import { Colors } from '../../constants/colors'
import { PageTheme } from '../../navigation/pageTheme'
import { appSourceFiles, readAppFile, type SourceFile } from '../helpers/appSourceFiles'
import { syntaxNodes } from '../helpers/syntaxNodes'

const PAGE = 'Colors.page'
/** What stands over a page and is dark or lets it through: photo viewers and the dimmed area around a sheet. */
const OVER_A_PAGE = /shadowBlack|scrim|overlay|whiteAlpha|transparent/i
/** Opaque and light: next to the page's colour each reads as another page. */
const LIGHT = /^Colors\.(white|surface|surfaceAlt|slateSurface|slateTintBg)$/
/** Rows of a white list, and a photo's empty frame. */
const NOT_A_PAGE = ['ListingBanner.tsx: thumbFallback', 'WizardSelectField.tsx: groupHeader', 'WizardSelectField.tsx: optionRow']

interface Style {
  name: string
  background: string
  keys: string[]
  fillsScreen: boolean
}

function stylesWithBackground(file: SourceFile): Style[] {
  return syntaxNodes(file)
    .filter(ts.isObjectLiteralExpression)
    .flatMap((style) => {
      const values = new Map(
        style.properties.filter(ts.isPropertyAssignment).map(({ name, initializer }) => [name.getText(), initializer.getText()]),
      )
      const background = values.get('backgroundColor')
      if (!background) return []
      const { parent } = style
      const name = ts.isPropertyAssignment(parent) ? parent.name.getText() : 'inline'
      return [{ name, background, keys: [...values.keys()], fillsScreen: values.get('flex') === '1' || values.get('flexGrow') === '1' }]
    })
}

const hasAny = ({ keys }: Style, pattern: RegExp) => keys.some((key) => pattern.test(key))
const isPage = (style: Style) => style.fillsScreen && !hasAny(style, /radius|^(min|max)?(width|height)|^borderWidth$/i)
const isSheet = (style: Style) => hasAny(style, /^borderTop(Left|Start)Radius$/) && !hasAny(style, /^position$/)
const isStrip = (style: Style) => hasAny(style, /^border(Top|Bottom)Width$/) && !hasAny(style, /radius|^borderWidth$/i)

function strayBackgrounds(files: SourceFile[]): string[] {
  return files.flatMap((file) =>
    stylesWithBackground(file)
      .filter((style) => {
        const { background } = style
        if (background === PAGE || OVER_A_PAGE.test(background)) return false
        return isPage(style) || isSheet(style) || (isStrip(style) && LIGHT.test(background))
      })
      .map(({ name }) => `${file.path.split('/').pop()}: ${name}`),
  )
}

const file = (style: string, path = 'src/Page.tsx'): SourceFile => ({ path, text: `const s = StyleSheet.create({ box: { ${style} } })` })

describe('one colour behind every page and every sheet', () => {
  it.each([
    ['a page', 'flex: 1, backgroundColor: Colors.surface'],
    ['a page in a colour of its own', "flex: 1, backgroundColor: '#F2FAFB'"],
    ['a sheet', 'borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: Colors.white'],
    ['a sheet with an outline', 'borderTopStartRadius: 24, borderTopWidth: 1, backgroundColor: Colors.surface'],
    ['a bar at the top of a page', 'borderBottomWidth: 1, backgroundColor: Colors.white'],
    ['a footer', 'paddingTop: 9, borderTopWidth: 1, backgroundColor: Colors.surface'],
  ])('stops %s that paints itself', (_what, style) => {
    expect(strayBackgrounds([file(style)])).toEqual(['Page.tsx: box'])
  })

  it.each([
    ['a sheet in the colour of the page', 'borderTopLeftRadius: 24, backgroundColor: Colors.page'],
    ['a photo viewer', 'flex: 1, backgroundColor: Colors.shadowBlack'],
    ['the dimmed area around a sheet', 'flex: 1, backgroundColor: Colors.scrimDark40'],
    ['a white card', 'flex: 1, borderRadius: 14, backgroundColor: Colors.white'],
    ['a white field', 'flex: 1, minHeight: 44, backgroundColor: Colors.surface'],
    ['a coloured notice', 'borderBottomWidth: 1, backgroundColor: Colors.warningBg'],
  ])('lets %s through', (_what, style) => {
    expect(strayBackgrounds([file(style)])).toEqual([])
  })

  it('finds no other colour in the app', () => {
    const files = appSourceFiles().filter(({ path }) => !path.startsWith('src/_parked/'))

    expect(files.flatMap(stylesWithBackground).length).toBeGreaterThan(500)
    expect(strayBackgrounds(files).sort()).toEqual(NOT_A_PAGE)
  })

  it.each([
    ['src/components/filters/quickFilterModalStyles.ts', 'modalContent'],
    ['src/screens/search/SearchScreen.tsx', 'sortModalContent'],
    ['src/components/chat/ReactionPicker.tsx', 'sheet'],
  ])('is behind the box of choices in %s', (path, box) => {
    expect(stylesWithBackground(readAppFile(path)).find(({ name }) => name === box)?.background).toBe(PAGE)
  })

  it('is what the navigators paint', () => {
    expect(PageTheme.colors.background).toBe(Colors.page)
    expect(readAppFile('app/_layout.tsx').text).toMatch(/<ThemeProvider value=\{PageTheme\}>\s*<Stack\b/)
  })

  it('is written once', () => {
    const value = new RegExp(Colors.page, 'i')
    expect(appSourceFiles().filter(({ text }) => value.test(text)).map(({ path }) => path)).toEqual(['src/constants/colors.ts'])
  })
})
