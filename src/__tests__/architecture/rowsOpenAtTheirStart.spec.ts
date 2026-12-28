/** The lint step checks the app's own files against this rule. Here, made-up rows prove that the rule still bites. */
import path from 'node:path'
import { Linter } from 'eslint'
import eslintConfig from '../../../eslint.config.js'

const linter = new Linter({ configType: 'flat', cwd: path.resolve(__dirname, '../../..') })
const PLAIN_ROW = '<ScrollView horizontal showsHorizontalScrollIndicator={false} />'

const problems = (jsx: string, file: string) =>
  linter.verify(`const x = ${jsx}`, eslintConfig, { filename: file }).map(({ message }) => message)

describe('a row that swipes opens at its first item', () => {
  it.each(['app/profile/favorites.tsx', 'src/features/browse/components/top/VisualBlock.tsx', 'src/components/chat/ChatInput.tsx'])(
    'a plain row has no place in %s',
    (file) => {
      expect(problems(PLAIN_ROW, file)).toEqual([
        'A row that swipes opens at its first item: use SwipeRow, or HorizontalCardRow for cards',
      ])
    },
  )

  it.each([
    ['the shared row itself', PLAIN_ROW, 'src/components/ui/SwipeRow.tsx'],
    ['a page that scrolls down', '<ScrollView showsVerticalScrollIndicator={false} />', 'app/profile/favorites.tsx'],
  ])('lets %s through', (_what, jsx, file) => {
    expect(problems(jsx, file)).toEqual([])
  })
})
