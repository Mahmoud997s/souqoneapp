/** The lint step checks the app's own files against these rules. Here, made-up imports prove that the rules still bite. */
import path from 'node:path'
import { Linter } from 'eslint'
import eslintConfig from '../../../eslint.config.js'

const linter = new Linter({ configType: 'flat', cwd: path.resolve(__dirname, '../../..') })

function importProblems(file: string, imported: string): (string | null)[] {
  return linter.verify(`import { x } from '${imported}'`, eslintConfig, { filename: file }).map(({ ruleId }) => ruleId)
}

describe('import direction between folders', () => {
  it.each([
    ['src/components/cards/ListingCard.tsx', '../../features/home/api/homeFeedTypes'],
    ['src/components/cards/ListingCard.tsx', '@/features/home/api/homeFeedTypes'],
    ['src/components/cards/model/cardModel.ts', '../../../screens/search/SearchScreen'],
    ['src/components/ui/AppButton.tsx', '../../../app/_layout'],
    ['src/components/navigation/BrandHeader.tsx', '../../features/home/hooks/useHomeFeed'],
    ['src/features/home/components/HomeScreen.tsx', '../../../screens/search/SearchScreen'],
    ['src/screens/search/SearchScreen.tsx', '../../../app/_layout'],
    ['src/utils/format.ts', '../features/home/utils/homeFeedTexts'],
    ['src/constants/colors.ts', '../features/home/utils/homeFeedTexts'],
    ['src/types/card.types.ts', '../features/home/api/homeFeedTypes'],
    ['src/utils/search/searchCards.ts', '../../screens/search/SearchScreen'],
    ['src/hooks/useSearchLogic.ts', '../screens/search/SearchScreen'],
    ['src/api/search.ts', '../screens/search/SearchScreen'],
  ])('%s cannot import %s', (file, imported) => {
    expect(importProblems(file, imported)).toEqual(['no-restricted-imports'])
  })

  it.each([
    ['src/components/cards/ListingCard.tsx', '../../features/favorites/useFavoriteToggle'],
    ['src/components/cards/ListingCard.tsx', '../ui/AppButton'],
    ['src/components/navigation/BrandHeader.tsx', '../../features/home/utils/homeHeaderMotion'],
    ['src/features/home/components/HomeScreen.tsx', '../../../components/cards/ListingCard'],
    ['src/hooks/useModeration.ts', '../features/home/hooks/dropHomeFeed'],
    ['app/(tabs)/index.tsx', '../../src/features/home/components/HomeScreen'],
    ['src/components/cards/__tests__/ListingCard.spec.tsx', '../../../features/home/api/homeFeedTypes'],
  ])('%s can import %s', (file, imported) => {
    expect(importProblems(file, imported)).toEqual([])
  })
})
