import { Image } from 'expo-image'
import { prefetchRowPhotos } from '../utils/prefetchRowPhotos'
import type { HomeRow } from '../utils/buildHomeRows'

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }))

const photo = (n: number) => `https://res.cloudinary.com/demo/image/upload/w_400/${n}.jpg`
const card = (n: number) => ({
  key: `k${n}`,
  kind: 'card' as const,
  layout: 'small' as const,
  entityType: 'CAR' as const,
  id: `c${n}`,
  card: { id: `c${n}`, title: 't', images: [{ url: photo(n) }] },
})

describe('prefetchRowPhotos', () => {
  let prefetch: jest.SpyInstance
  beforeEach(() => {
    prefetch = jest.spyOn(Image, 'prefetch').mockResolvedValue(true)
  })
  afterEach(() => prefetch.mockRestore())

  it('asks once for the first photo of every card in new rows, into the cards’ cache', () => {
    const rows: HomeRow[] = [
      { type: 'large', key: 'r1', item: card(1) },
      { type: 'pair', key: 'r2', items: [card(2), card(3)] },
      { type: 'strip', key: 'r3', strip: { type: 'quick_picks', title: 's', items: [card(4)] } },
    ]
    prefetchRowPhotos(rows)
    expect(prefetch).toHaveBeenCalledTimes(1)
    expect(prefetch).toHaveBeenCalledWith([photo(1), photo(2), photo(3), photo(4)], { cachePolicy: 'memory-disk' })

    // The next page keeps the old rows: only the new row is asked for.
    prefetchRowPhotos([...rows, { type: 'large', key: 'r4', item: card(5) }])
    expect(prefetch).toHaveBeenCalledTimes(2)
    expect(prefetch).toHaveBeenLastCalledWith([photo(5)], { cachePolicy: 'memory-disk' })

    prefetchRowPhotos(rows)
    expect(prefetch).toHaveBeenCalledTimes(2)
  })
})
