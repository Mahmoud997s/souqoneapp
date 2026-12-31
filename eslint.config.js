// Lint is limited on purpose to six things: the rules of hooks, because a hook called after an
// early return crashes a screen when its data changes, the direction of imports between folders,
// no scroll bar anywhere, because the phone draws one unless each list says not to, no row that swipes
// without a start of its own, because an Arabic one may otherwise open at its end, no font written
// outside its one file, and the size of the files of the home, the browse and search pages and the cards, so that they stay short.
// Add other rules only together with the fixes they require.
const tsParser = require('@typescript-eslint/parser')
const reactHooks = require('eslint-plugin-react-hooks')

/**
 * Stops the code of a folder, tests aside, from importing what the pattern names, by a relative path or by @/.
 * @type {(folders: string[], pattern: string, message: string) => import('eslint').Linter.Config}
 */
const noImportsFrom = (folders, pattern, message) => ({
  files: folders.map((folder) => `${folder}/**/*.{ts,tsx}`),
  ignores: ['**/__tests__/**', '**/*.{spec,test}.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: [{ regex: `^(@|\\.\\.?(/\\.\\.)*)(/src)?/${pattern}`, caseSensitive: true, message }] },
    ],
  },
})

/** What scrolls, plain or animated: React Native's own and FlashList. */
const SCROLLS = '/^(Animated)?(ScrollView|FlatList|SectionList|FlashList)$/'
const OPENS_SCROLL = `JSXOpeningElement:matches([name.name=${SCROLLS}], [name.property.name=${SCROLLS}])`
const HORIZONTAL = ':has(> JSXAttribute[name.name="horizontal"])'
const without = (/** @type {string} */ prop) => `:not(:has(> JSXAttribute[name.name="${prop}"][value.expression.value=false]))`

const NO_SCROLL_BAR = [
  {
    selector: `${OPENS_SCROLL}${HORIZONTAL}${without('showsHorizontalScrollIndicator')}`,
    message: 'The app shows no scroll bar: add showsHorizontalScrollIndicator={false}',
  },
  {
    selector: `${OPENS_SCROLL}:not(${HORIZONTAL})${without('showsVerticalScrollIndicator')}`,
    message: 'The app shows no scroll bar: add showsVerticalScrollIndicator={false}',
  },
]

/** SwipeRow alone draws a plain row. */
const NO_ROW_WITHOUT_START = [
  {
    selector: `JSXOpeningElement[name.name="ScrollView"]${HORIZONTAL}`,
    message: 'A row that swipes opens at its first item: use SwipeRow, or HorizontalCardRow for cards',
  },
]

const styleOf = (/** @type {string} */ names) => `ObjectExpression > Property:matches([key.name=${names}], [key.value=${names}])`

/** A size, a line height or a weight of its own, and a font by its name. `fontFamily: Fonts.bold` changes only the weight. */
const NO_OWN_FONT = [
  {
    selector: `${styleOf('/^(fontSize|lineHeight|fontWeight)$/')}, ${styleOf('"fontFamily"')}:not([value.object.name="Fonts"])`,
    message: 'Fonts and their sizes stand in src/constants/typography.ts: spread one of its styles, as in ...Typography.body.bold',
  },
]

const SHORT_FOLDERS = [
  'src/features/home',
  'src/features/listing-detail',
  'src/features/browse',
  'src/features/search',
  'src/features/listing-form',
  'src/components/cards',
  'src/components/states',
]

/**
 * Holds the files a pattern names, tests aside, to a number of lines.
 * @type {(names: string, lines: number) => import('eslint').Linter.Config}
 */
const shortFiles = (names, lines) => ({
  files: SHORT_FOLDERS.map((folder) => `${folder}/**/${names}`),
  ignores: ['**/__tests__/**', '**/*.spec.{ts,tsx}'],
  rules: { 'max-lines': ['error', { max: lines }] },
})

const BELOW_SCREENS = 'Code shared by screens does not know the screen it is in. Move what both need to src/components or src/utils'

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    ignores: ['node_modules/**', '.expo/**', 'dist/**', 'coverage/**', 'ios/**', 'android/**', 'src/_parked/**'],
  },
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' },
    },
    plugins: { 'react-hooks': reactHooks },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
    },
  },
  {
    files: ['app/**/*.ts', 'src/**/*.ts'],
    ignores: ['**/__tests__/**', '**/*.{spec,test}.ts', 'src/constants/typography.ts'],
    rules: { 'no-restricted-syntax': ['error', ...NO_OWN_FONT] },
  },
  {
    files: ['app/**/*.tsx', 'src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/*.{spec,test}.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...NO_SCROLL_BAR, ...NO_ROW_WITHOUT_START, ...NO_OWN_FONT] },
  },
  {
    files: ['src/components/ui/SwipeRow.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...NO_SCROLL_BAR, ...NO_OWN_FONT] },
  },
  shortFiles('*.{ts,tsx}', 250),
  shortFiles('use*.ts', 200),
  {
    files: SHORT_FOLDERS.map((folder) => `${folder}/**/*.ts`),
    ignores: ['**/__tests__/**', '**/*.spec.ts', '**/use*.ts'],
    rules: { 'max-lines-per-function': ['error', { max: 50 }] },
  },
  noImportsFrom(['src/screens'], 'app/', 'A route in app/ imports its screen, never the other way round'),
  noImportsFrom(['src/features'], '(app|screens)/', BELOW_SCREENS),
  // Favourites are the one feature that every card uses.
  noImportsFrom(['src/components'], '((app|screens)/|features/(?!favorites/))', BELOW_SCREENS),
  noImportsFrom(['src/utils', 'src/constants', 'src/types'], '(app|features|screens)/', BELOW_SCREENS),
  noImportsFrom(['src/api', 'src/hooks', 'src/navigation', 'src/services', 'src/store'], '(app|screens)/', BELOW_SCREENS),
]

module.exports = config
