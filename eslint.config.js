// Lint is limited on purpose to three things: the rules of hooks, because a hook called after an
// early return crashes a screen when its data changes, the direction of imports between folders,
// and no scroll bar anywhere, because the phone draws one unless each list says not to.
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
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
    },
  },
  {
    files: ['app/**/*.tsx', 'src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/*.{spec,test}.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `${OPENS_SCROLL}${HORIZONTAL}${without('showsHorizontalScrollIndicator')}`,
          message: 'The app shows no scroll bar: add showsHorizontalScrollIndicator={false}',
        },
        {
          selector: `${OPENS_SCROLL}:not(${HORIZONTAL})${without('showsVerticalScrollIndicator')}`,
          message: 'The app shows no scroll bar: add showsVerticalScrollIndicator={false}',
        },
      ],
    },
  },
  noImportsFrom(['src/screens'], 'app/', 'A route in app/ imports its screen, never the other way round'),
  noImportsFrom(['src/features'], '(app|screens)/', BELOW_SCREENS),
  // Favourites are the one feature that every card uses.
  noImportsFrom(['src/components'], '((app|screens)/|features/(?!favorites/))', BELOW_SCREENS),
  noImportsFrom(['src/utils', 'src/constants', 'src/types'], '(app|features|screens)/', BELOW_SCREENS),
  noImportsFrom(['src/api', 'src/hooks', 'src/navigation', 'src/services', 'src/store'], '(app|screens)/', BELOW_SCREENS),
]

module.exports = config
