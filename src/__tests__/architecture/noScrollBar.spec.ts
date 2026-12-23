/** The lint step checks the app's own files against this rule. Here, made-up lists prove that the rule still bites. */
import path from 'node:path'
import { Linter } from 'eslint'
import eslintConfig from '../../../eslint.config.js'

const linter = new Linter({ configType: 'flat', cwd: path.resolve(__dirname, '../../..') })

function problems(jsx: string, file = 'src/screens/search/SearchScreen.tsx'): string[] {
  return linter.verify(`const x = ${jsx}`, eslintConfig, { filename: file }).map(({ message }) => message)
}

const DOWN = 'The app shows no scroll bar: add showsVerticalScrollIndicator={false}'
const ALONG = 'The app shows no scroll bar: add showsHorizontalScrollIndicator={false}'

describe('no scroll bar anywhere', () => {
  it.each([
    ['a plain list', '<FlatList data={d} />', DOWN],
    ['a list with typed rows', '<SectionList<Row, Section> sections={d} />', DOWN],
    ['a page with something in it', '<ScrollView><View /></ScrollView>', DOWN],
    ['an animated page', '<Animated.ScrollView onScroll={f} />', DOWN],
    ['an animated list', '<AnimatedFlashList data={d} />', DOWN],
    ['a row that swipes', '<FlashList horizontal data={d} />', ALONG],
    ['a row that hides the bar of the other direction', '<ScrollView horizontal showsVerticalScrollIndicator={false} />', ALONG],
    ['a bar that is asked for', '<ScrollView showsVerticalScrollIndicator />', DOWN],
    ['a bar that comes and goes', '<ScrollView showsVerticalScrollIndicator={isLong} />', DOWN],
    ['a page whose child hides its own', '<ScrollView><FlatList horizontal showsHorizontalScrollIndicator={false} /></ScrollView>', DOWN],
  ])('stops %s', (_what, jsx, message) => {
    expect(problems(jsx)).toEqual([message])
  })

  it.each([
    ['a list that hides it', '<Animated.FlatList data={d} showsVerticalScrollIndicator={false} />'],
    ['a row that hides it', '<ScrollView horizontal showsHorizontalScrollIndicator={false} />'],
    ['the page of the forms, which hides it for all of them', '<WizardKeyboardScrollView onScroll={f} />'],
  ])('lets %s through', (_what, jsx) => {
    expect(problems(jsx)).toEqual([])
  })

  it.each(['app/profile/notifications.tsx', 'src/features/home/components/list/HomeList.tsx', 'src/components/ui/AppSelect.tsx'])(
    'watches %s',
    (file) => {
      expect(problems('<FlatList />', file)).toEqual([DOWN])
    },
  )
})
