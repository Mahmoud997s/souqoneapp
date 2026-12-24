/** The lint step checks the app's own files against this rule. Here, made-up styles prove that the rule still bites. */
import path from 'node:path'
import { Linter } from 'eslint'
import eslintConfig from '../../../eslint.config.js'

const linter = new Linter({ configType: 'flat', cwd: path.resolve(__dirname, '../../..') })

function problems(style: string, file = 'src/components/cards/OperatorCard.tsx'): string[] {
  return linter.verify(`const s = { text: ${style} }`, eslintConfig, { filename: file }).map(({ message }) => message)
}

const FROM_ONE_FILE = 'Fonts and their sizes stand in src/constants/typography.ts: spread one of its styles, as in ...Typography.body.bold'

describe('one source for fonts and their sizes', () => {
  it.each([
    ['a font by its name', "{ fontFamily: 'Cairo_700Bold' }"],
    ['a size', '{ fontSize: 13 }'],
    ['a size worked out on the spot', '{ fontSize: size * 0.4 }'],
    ['a line height over a shared style', '{ ...Typography.body.bold, lineHeight: 18 }'],
    ['a weight the phone would fake', "{ fontWeight: '700' }"],
    ['a quoted name', "{ 'fontSize': 13 }"],
  ])('stops %s', (_what, style) => {
    expect(problems(style)).toEqual([FROM_ONE_FILE])
  })

  it.each([
    ['a shared style', '{ ...Typography.body.bold, color: Colors.white }'],
    ['a change of weight alone', '{ fontFamily: Fonts.bold }'],
    ['a height taken from a shared style', '{ height: Typography.body.bold.lineHeight }'],
  ])('lets %s through', (_what, style) => {
    expect(problems(style)).toEqual([])
  })

  it.each(['app/_layout.tsx', 'app/chat/styles.ts', 'src/features/home/homeTokens.ts', 'src/screens/search/SearchScreen.tsx'])('watches %s', (file) => {
    expect(problems('{ fontSize: 13 }', file)).toEqual([FROM_ONE_FILE])
  })

  it('leaves the source itself alone', () => {
    expect(problems('{ fontSize: 13 }', 'src/constants/typography.ts')).toEqual([])
  })
})
