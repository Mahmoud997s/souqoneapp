import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { refusedBy, type ContractSection } from '../../../__tests__/helpers/backendContract'
import { isRangeKey, type BrowseState, type Filters } from '../model/filters'
import { withFilter } from '../model/filterRules'
import { yearRanges } from '../model/ranges'
import type { BrowseSection, OptionLists } from '../model/section'
import { BUSES } from '../sections/buses/busesSection'
import { CARS } from '../sections/cars/carsSection'
import { EQUIPMENT } from '../sections/equipment/equipmentSection'
import { browseServer, resetServer } from './browseServer'

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./browseServer').answerGet(...ask) },
}))

const SECTIONS = { cars: CARS, buses: BUSES, equipment: EQUIPMENT } satisfies Partial<Record<ContractSection, BrowseSection>>
const NAMES = ['cars', 'buses', 'equipment'] as const

beforeEach(() => resetServer())

async function listsOf(section: BrowseSection): Promise<OptionLists> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: React.PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const { result, unmount } = await renderHook(() => section.useOptions({}), { wrapper })
  await waitFor(() => expect(result.current.brand?.options.length).toBeGreaterThan(0))
  const lists = { ...result.current, [section.circles.key]: section.circles }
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
    return (lists[key]?.options ?? []).map(({ value }) => withFilter({}, key, value))
  })
  const prices = [{ deal: 'SALE' }, { deal: 'RENTAL' }].flatMap((filters) => {
    const { ranges, max } = section.priceScale(filters)
    return [...ranges, [0, max] as const].map((price) => ({ ...filters, price }))
  })
  const ends = rowsOf(section).flatMap((row) => {
    if (row.kind !== 'slider' || row.key === 'price' || !isRangeKey(row.key)) return []
    return [withFilter({}, row.key, [row.scale.min, row.scale.max])]
  })
  return [...choices, ...prices, ...ends, ...yearRanges().map((year) => ({ year }))]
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
    const empty = rowsOf(section).flatMap((row) => (row.kind === 'chips' && !lists[row.key]?.options.length ? [row.key] : []))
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
    for (const { id } of section.sorts) refused.push(...refusedBy(name, await sent(section, { sort: id })))
    expect(refused).toEqual([])
  })
})
