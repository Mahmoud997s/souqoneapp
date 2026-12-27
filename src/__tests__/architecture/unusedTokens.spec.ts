/** knip sees exports, not the keys of an object, so a colour, a shadow or a size nobody reads is caught here. */
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { CardSystem } from '../../constants/cardSystem'
import { BrandColors, Colors } from '../../constants/colors'
import { FilterGlassTokens, QuickChipTokens, SoftTactileTokens } from '../../constants/filterGlassTokens'
import { BrandFillTokens, Gradients } from '../../constants/gradients'
import { PublicProfileTokens } from '../../constants/publicProfileTokens'
import { Radius } from '../../constants/radius'
import { ReviewsTokens } from '../../constants/reviewsTokens'
import { Shadows } from '../../constants/shadows'
import { Spacing } from '../../constants/spacing'
import { BrandHeaderTokens, GlassFaceTokens, TopBarTokens } from '../../constants/topBarTokens'
import { Typography } from '../../constants/typography'
import { WHITE_BAR } from '../../constants/whiteBar'
import { BROWSE } from '../../features/browse/browseTokens'
import { HOME } from '../../features/home/homeTokens'
import { appSourceFiles } from '../helpers/appSourceFiles'

type Tokens = Readonly<Record<string, unknown>>

const isGroup = (value: unknown): value is Tokens => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Every token by its full name. A shadow and a border are one token each, whatever they hold. */
function namesIn(tokens: Tokens, name: string, depth: number): string[] {
  return Object.entries(tokens).flatMap(([key, value]) => {
    const path = `${name}.${key}`
    return depth > 1 && isGroup(value) ? namesIn(value, path, depth - 1) : [path]
  })
}

/** The code with `VISUAL.after` written out as `BROWSE.visual.after`, where `const { visual: VISUAL } = BROWSE`. */
function withFullNames(text: string, name: string): string {
  const taken = new RegExp(`const \\{([^}]*)\\} = ${name}\\b(?!\\.)`, 'g')
  const groups = [...text.matchAll(taken)].flatMap(([, names]) => [...names.matchAll(/(\w+)(?:: (\w+))?/g)])
  return groups.reduce(
    (code, [, group, ownName = group]) => code.replace(new RegExp(`(?<!(?<!\\.\\.)\\.|\\w)${ownName}\\b(?!\\s*:)`, 'g'), `${name}.${group}`),
    text.replace(taken, ''),
  )
}

/** What the source reads, group by group: "CardSystem.radius.badge" reads its two groups by name only. */
function readsIn(sources: string[], name: string): Set<string> {
  const read = new RegExp(`\\b${name}(?:\\??\\.\\w+)+`, 'g')
  return new Set(sources.flatMap((text) => withFullNames(text, name).match(read) ?? []))
}

/** Reading a whole group, to spread it or take it apart, reads everything in it. */
function findUnused(sources: string[], name: string, tokens: Tokens, depth = 1): string[] {
  const reads = [...readsIn(sources, name)]
  return namesIn(tokens, name, depth).filter((path) => !reads.some((read) => `${read}.`.startsWith(`${path}.`) || path.startsWith(`${read}.`)))
}

const appSource = () => appSourceFiles().map(({ text }) => text)

describe('every token is used', () => {
  const tokens = { white: '#fff', radius: { card: 16, badge: 100 } }

  it('reports a token nobody reads, in a group or not', () => {
    expect(findUnused(['a = T.radius.card'], 'T', tokens, 2)).toEqual(['T.white', 'T.radius.badge'])
  })

  it('takes a group that is read whole as used', () => {
    expect(findUnused(['const { badge } = T.radius; b = T.white'], 'T', tokens, 2)).toEqual([])
  })

  it('follows a group that a file calls by a name of its own', () => {
    expect(findUnused(['const { radius: R } = T; a = R.card; b = T.white'], 'T', tokens, 2)).toEqual(['T.radius.badge'])
    expect(findUnused(['const { radius: R } = T; const { card } = R; b = T.white'], 'T', tokens, 2)).toEqual([])
  })

  it('does not take a longer name for the token it starts with', () => {
    expect(findUnused(['a = T.whiteAlpha80; b = T.radius'], 'T', tokens, 2)).toEqual(['T.white'])
  })

  it.each(
    Object.entries({
      BottomBarTokens,
      BrandColors,
      BrandFillTokens,
      BrandHeaderTokens,
      Colors,
      GlassFaceTokens,
      Gradients,
      PublicProfileTokens,
      Radius,
      ReviewsTokens,
      Shadows,
      Spacing,
      TopBarTokens,
      Typography,
      WHITE_BAR,
    }),
  )('finds none in %s', (name, all) => {
    expect(findUnused(appSource(), name, all)).toEqual([])
  })

  it.each(Object.entries({ BROWSE, CardSystem, FilterGlassTokens, HOME, QuickChipTokens, SoftTactileTokens }))('finds none in the groups of %s', (name, all) => {
    expect(findUnused(appSource(), name, all, 2)).toEqual([])
  })
})
