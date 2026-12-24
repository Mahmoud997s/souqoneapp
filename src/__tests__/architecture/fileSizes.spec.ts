/** The lint step checks the files of the home, the detail page, the cards and the states. Here, made-up files prove that the rules still bite. */
import path from 'node:path'
import { Linter } from 'eslint'
import eslintConfig from '../../../eslint.config.js'

const linter = new Linter({ configType: 'flat', cwd: path.resolve(__dirname, '../../..') })
const problems = (file: string, code: string) => linter.verify(code, eslintConfig, { filename: file }).map(({ ruleId }) => ruleId)

const linesOfCode = (count: number) => Array.from({ length: count }, (_, i) => `export const n${i} = ${i}`).join('\n')
const functionOf = (lines: number) => `export function f() {\n${'  f()\n'.repeat(lines - 2)}}`

describe('the size of the files of the home, the detail page and the cards', () => {
  it.each([
    ['src/features/home/components/HomeScreen.tsx', 250],
    ['src/components/cards/ListingCard.tsx', 250],
    ['src/features/home/hooks/useHomeFeed.ts', 200],
    ['src/features/listing-detail/components/DetailPage.tsx', 250],
    ['src/components/states/StateBlock.tsx', 250],
  ])('%s has at most %s lines', (file, max) => {
    expect(problems(file, linesOfCode(max))).toEqual([])
    expect(problems(file, linesOfCode(max + 1))).toEqual(['max-lines'])
  })

  it('a function outside a component or a hook has at most 50 lines', () => {
    const file = 'src/features/home/utils/buildHomeRows.ts'
    expect(problems(file, functionOf(50))).toEqual([])
    expect(problems(file, functionOf(51))).toEqual(['max-lines-per-function'])
  })

  it('asks nothing of a test or of another folder', () => {
    expect(problems('src/features/home/__tests__/HomeList.spec.tsx', linesOfCode(400))).toEqual([])
    expect(problems('app/cars/browse.tsx', linesOfCode(400))).toEqual([])
  })
})
