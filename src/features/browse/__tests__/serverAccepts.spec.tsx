import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { refusedBy, type ContractSection } from '../../../__tests__/helpers/backendContract'
import type { BrowseState, Filters } from '../model/filters'
import { withAnswer, withFilter } from '../model/filterRules'
import { listOf } from '../model/filterWords'
import { yearRanges } from '../model/ranges'
import type { BrowseSection, OptionLists } from '../model/section'
import { BUSES } from '../sections/buses/busesSection'
import { CARS } from '../sections/cars/carsSection'
import { EQUIPMENT } from '../sections/equipment/equipmentSection'
import { OPERATORS } from '../sections/operators/operatorsSection'
import { PARTS } from '../sections/parts/partsSection'
import { SERVICES } from '../sections/services/servicesSection'
import { browseServer, resetServer } from './browseServer'

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./browseServer').answerGet(...ask) },
}))

const SECTIONS = { cars: CARS, buses: BUSES, equipment: EQUIPMENT, operators: OPERATORS, parts: PARTS, services: SERVICES } satisfies Partial<Record<ContractSection, BrowseSection>>
const NAMES = ['cars', 'buses', 'equipment', 'operators', 'parts', 'services'] as const

beforeEach(() => resetServer())

async function listsOf(section: BrowseSection): Promise<OptionLists> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: React.PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const { result, unmount } = await renderHook(() => section.useOptions({}), { wrapper })
  await waitFor(() => expect(Object.values(result.current).filter(({ isLoading }) => isLoading)).toEqual([]))
  const lists = result.current
  await unmount()
  client.clear()
  return lists
}

const rowsOf = ({ sheet }: BrowseSection) => [...sheet.main, ...sheet.more]

/** Each choice of the page alone, and each range and slider's end. */
function offeredFilters(section: BrowseSection, lists: OptionLists): Filters[] {
  const choices = rowsOf(section).flatMap((row) => {
    if (row.kind !== 'chips' && row.kind !== 'pick') return []
    const { key } = row
    if (key === 'governorate' || key === 'wilaya') return []
    return listOf(section, lists, key).options.map(({ value }) => withAnswer({}, key, value))
  })
  const texts = rowsOf(section).flatMap((row) => (row.kind === 'text' ? [withFilter({}, row.key, row.example)] : []))
  const switches = rowsOf(section).flatMap((row): Filters[] => {
    if (row.kind === 'switch') return [withFilter({}, row.key, true)]
    return row.kind === 'near' ? [{ nearMe: { lat: 23.61, lng: 58.47 } }] : []
  })
  const kindsOfAd = [{}, ...listOf(section, lists, 'deal').options.map(({ value }) => withFilter({}, 'deal', value))]
  const money = rowsOf(section).flatMap((row) => {
    if (row.kind !== 'slider' || 'scale' in row) return []
    return kindsOfAd.flatMap((filters) => {
      const scale = section.priceScale?.(filters)
      return scale ? [...scale.ranges, [0, scale.max] as const].map((range) => withFilter(filters, row.key, range)) : []
    })
  })
  const ends = rowsOf(section).flatMap((row) => {
    if (row.kind !== 'slider' || !('scale' in row)) return []
    return [withFilter({}, row.key, [row.scale.min, row.scale.max])]
  })
  const years = section.pills.includes('year') ? yearRanges().map((year) => ({ year })) : []
  return [...choices, ...texts, ...switches, ...money, ...ends, ...years]
}

/** What reaches the server when the page asks for its first ads with this chosen. */
async function sent(section: BrowseSection, state: Partial<BrowseState>): Promise<object> {
  await section
    .request({ text: '', filters: {}, sort: null, ...state })
    .read({ page: 1, limit: 20, signal: new AbortController().signal })
  return browseServer.asked.at(-1)?.params ?? {}
}

describe.each(NAMES)('the server accepts everything the %s page offers', (name) => {
  const section: BrowseSection = SECTIONS[name]

  it('every filter of the sheet has something to choose', async () => {
    const lists = await listsOf(section)
    const empty = rowsOf(section).flatMap((row) => (row.kind === 'chips' && !listOf(section, lists, row.key).options.length ? [row.key] : []))
    expect(empty).toEqual([])
  })

  it('every choice, range and slider’s end', async () => {
    const offered = offeredFilters(section, await listsOf(section))
    const refused = []
    for (const filters of offered) refused.push(...refusedBy(name, await sent(section, { filters })))
    expect(refused).toEqual([])
  })

  it('every choice asks for something: none of them is lost on the way', async () => {
    const offered = offeredFilters(section, await listsOf(section))
    const lost = []
    for (const filters of offered) {
      const { page: _page, limit: _limit, ...asked } = JSON.parse(JSON.stringify(await sent(section, { filters })))
      if (Object.keys(asked).length < Object.keys(filters).length) lost.push(filters)
    }
    expect(lost).toEqual([])
  })

  it('every order', async () => {
    const refused = []
    for (const { id } of section.sorts ?? []) refused.push(...refusedBy(name, await sent(section, { sort: id })))
    expect(refused).toEqual([])
  })
})
