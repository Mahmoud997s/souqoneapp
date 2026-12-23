import all from '../../../__tests__/contract/backend-home-feed/first-page-all.json'
import cars from '../../../__tests__/contract/backend-home-feed/first-page-cars.json'
import operators from '../../../__tests__/contract/backend-home-feed/first-page-operators.json'
import nextPage from '../../../__tests__/contract/backend-home-feed/next-page.json'
import empty from '../../../__tests__/contract/backend-home-feed/empty.json'
import guest from '../../../__tests__/contract/backend-home-feed/guest.json'
import redisDown from '../../../__tests__/contract/backend-home-feed/redis-down.json'
import { HomeFeedContractError, parseHomeFeedPage } from '../api/parseHomeFeed'

let warn: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => warn.mockRestore())

describe("the server's own examples", () => {
  it.each([
    ['first-page-all', all, 'all'],
    ['first-page-cars', cars, 'cars'],
    ['first-page-operators', operators, 'operators'],
    ['next-page', nextPage, 'all'],
    ['empty', empty, 'all'],
    ['guest', guest, 'all'],
    ['redis-down', redisDown, 'all'],
  ] as const)('%s is read whole, with nothing dropped', (_name, example, section) => {
    // Not read here: the size (every card is large), and whether the order is the reader's own.
    const { personalized: _personalized, ...page } = example
    const items = example.items.map(({ layout: _layout, ...item }) => item)
    expect(parseHomeFeedPage(example, section)).toEqual({ ...page, items })
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('an answer that is not the contract', () => {
  it.each([
    ['another contract number', { ...all, contractVersion: 1 }],
    ["another tab's page", { ...all, section: 'cars' }],
    ['no list', { ...all, items: undefined }],
    ['no time', { ...all, generatedAt: undefined }],
    ['no place', { ...all, location: null }],
    ['an unknown place source', { ...all, location: { ...all.location, source: 'ip' } }],
    ['a cursor that is not text', { ...all, nextCursor: 5 }],
    ['no word on whether more comes', { ...all, hasMore: undefined }],
    ['not an object', 'oops'],
    ['nothing', null],
  ])('throws for %s', (_case, answer) => {
    expect(() => parseHomeFeedPage(answer, 'all')).toThrow(HomeFeedContractError)
  })
})

// «اعلان صاحب الحساب ميظهرلوش» (Dec 23).
describe("the viewer's own ads", () => {
  const owned = <T extends { card: object }>(listing: T) => ({ ...listing, card: { ...listing.card, isOwn: true } })

  it('are in no part of the home, and nothing is said about them', () => {
    const { quickPicks, nearbyServices, operators, operatorsOnline } = all.modules
    const read = parseHomeFeedPage(
      {
        ...all,
        items: all.items.map((item, i) => (i === 1 ? owned(item) : item)),
        modules: {
          operatorsOnline,
          quickPicks: [owned(quickPicks[0]), ...quickPicks.slice(1)],
          nearbyServices: [owned(nearbyServices[0]), ...nearbyServices.slice(1)],
          operators: [owned(operators[0]), ...operators.slice(1)],
        },
      },
      'all',
    )
    const keysOf = (listings: readonly { key: string }[] | undefined) => listings?.map(({ key }) => key)
    expect(keysOf(read.items)).toEqual(keysOf(all.items.filter((_item, i) => i !== 1)))
    expect(keysOf(read.modules?.quickPicks)).toEqual(keysOf(quickPicks.slice(1)))
    expect(keysOf(read.modules?.nearbyServices)).toEqual(keysOf(nearbyServices.slice(1)))
    expect(keysOf(read.modules?.operators)).toEqual(keysOf(operators.slice(1)))
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('a phone outside the service area', () => {
  const readWith = (extra: object) =>
    parseHomeFeedPage({ ...all, location: { ...all.location, ...extra } }, 'all').location.outsideServiceArea

  it.each([
    ['the server says so', { outsideServiceArea: true }, true],
    ['the server says nothing', {}, undefined],
    ['the word is not one this version knows', { outsideServiceArea: 'far' }, undefined],
  ])('%s', (_case, extra, isOutside) => {
    expect(readWith(extra)).toBe(isOutside)
  })
})

describe('a part that can not be read', () => {
  const [first, second, ...rest] = all.items

  it.each([
    ['no listing in it', { ...second, card: null }],
    ['a listing without an id', { ...second, card: { title: 'x' } }],
    ['a type this version does not know', { ...second, entityType: 'JOB' }],
    ['no key', { ...second, key: undefined }],
    ['nothing at all', null],
  ])('a card with %s goes alone, and the rest shows', (_case, broken) => {
    const page = parseHomeFeedPage({ ...all, items: [first, broken, ...rest] }, 'all')
    expect(page.items.map(({ key }) => key)).toEqual([first, ...rest].map(({ key }) => key))
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('names the card that was left out by its type and id', () => {
    parseHomeFeedPage({ ...all, items: [{ ...first, card: null }] }, 'all')
    expect(warn).toHaveBeenCalledWith('[HomeFeed:UnreadableCard]', { message: `${first.entityType}:${first.id}` })
  })

  it('a broken card in a module goes alone too', () => {
    const [pick, ...picks] = all.modules.quickPicks
    const page = parseHomeFeedPage({ ...all, modules: { ...all.modules, quickPicks: [{ ...pick, id: 7 }, ...picks] } }, 'all')
    expect(page.modules).toEqual({ ...all.modules, quickPicks: picks })
  })

  it.each([
    ['a missing module', { ...all.modules, operators: undefined }],
    ['no online count', { ...all.modules, operatorsOnline: null }],
    ['a list in their place', []],
  ])('modules with %s are hidden, and the list still shows', (_case, modules) => {
    const page = parseHomeFeedPage({ ...all, modules }, 'all')
    expect(page.modules).toBeNull()
    expect(page.items).toHaveLength(all.items.length)
  })
})
