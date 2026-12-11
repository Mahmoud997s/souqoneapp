import { CardItemLike, getCardImages } from '../../utils/cardItemHelpers'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

type Loose = Record<string, unknown>

type ImageEntry = string | { url?: string; path?: string } | null

/**
 * Copy of the image expression each card used before the shared helper (it read the row as `raw`).
 * `serviceRaw` mirrors ServiceCard's `item.raw || {}`.
 */
function legacyImages(
  item: Loose,
  { serviceRaw = false }: { serviceRaw?: boolean } = {},
): string[] {
  const rawData = (item.raw || (serviceRaw ? {} : item)) as Loose
  const itemImages = item.images as ImageEntry[] | undefined
  const rawImagesList = rawData.images as ImageEntry[] | undefined
  const first = itemImages
  const second = rawImagesList
  const single = item.imageUrl || rawData.imageUrl || item.image || rawData.image
  const rawImages = (first && first.length > 0)
    ? first
    : (second && second.length > 0)
      ? second
      : single
        ? [single as ImageEntry]
        : []
  return rawImages
    .map((img) => (typeof img === 'string' ? img : img?.url || img?.path))
    .filter(Boolean) as string[]
}

/** Copy of the mapper's image list before the single-picture fallback moved into it. */
function oldMappedImages(images: unknown): string[] {
  return ((images ?? []) as ImageEntry[])
    .map((img) => (typeof img === 'string' ? img : img?.url ?? img?.path ?? ''))
    .filter(Boolean) as string[]
}

interface Case {
  description: string
  /** A server row, as the list hooks hand it to the mappers. */
  row: Loose
  expected: string[]
}

const cases: Case[] = [
  { description: 'string list', row: { images: ['a.jpg', 'b.jpg'] }, expected: ['a.jpg', 'b.jpg'] },
  {
    description: 'object list with url and path entries',
    row: { images: [{ url: 'u.jpg' }, { path: 'p.jpg' }, { url: '', path: 'q.jpg' }] },
    expected: ['u.jpg', 'p.jpg'],
  },
  {
    description: 'null, empty and blank entries are dropped',
    row: { images: [null, '', { url: '' }, {}, 'ok.jpg'] },
    expected: ['ok.jpg'],
  },
  {
    description: 'a list with only an empty url falls back to its path',
    row: { images: [{ url: '', path: 'q.jpg' }] },
    expected: ['q.jpg'],
  },
  {
    description: 'a list that yields nothing does not fall back to the single picture',
    row: { images: [{ url: '' }], imageUrl: 'single.jpg' },
    expected: [],
  },
  { description: 'single imageUrl', row: { imageUrl: 'url.jpg' }, expected: ['url.jpg'] },
  { description: 'single image', row: { image: 'image.jpg' }, expected: ['image.jpg'] },
  { description: 'imageUrl beats image', row: { imageUrl: 'url.jpg', image: 'image.jpg' }, expected: ['url.jpg'] },
  { description: 'single object reads url', row: { imageUrl: { url: 'obj.jpg' } }, expected: ['obj.jpg'] },
  { description: 'an empty list falls back to the single picture', row: { images: [], imageUrl: 'url.jpg' }, expected: ['url.jpg'] },
  { description: 'lists win over single fields', row: { images: ['list.jpg'], imageUrl: 'single.jpg' }, expected: ['list.jpg'] },
  { description: 'no images anywhere', row: { title: 'x' }, expected: [] },
]

const mappers = [
  ['mapListingToCard', mapListingToCard],
  ['mapBusToCard', mapBusToCard],
  ['mapEquipmentToCard', mapEquipmentToCard],
  ['mapPartToCard', mapPartToCard],
  ['mapServiceToCard', mapServiceToCard],
] as const

describe('Card pictures come from the mapped item', () => {
  describe.each(mappers)('%s', (_name, mapper) => {
    it.each(cases)('$description', ({ row, expected }) => {
      expect(getCardImages(mapper({ id: 'r1', ...row }))).toEqual(expected)
    })

    it.each(cases)('same pictures as the cards showed before: $description', ({ row }) => {
      const fullRow: Loose = { id: 'r1', ...row }
      const before = { images: oldMappedImages(fullRow.images), raw: fullRow }
      expect(getCardImages(mapper(fullRow))).toEqual(legacyImages(before))
      expect(getCardImages(mapper(fullRow))).toEqual(legacyImages(before, { serviceRaw: true }))
    })
  })

  it('the helper reads only the mapped list', () => {
    const item = { images: [], raw: { images: ['row.jpg'], imageUrl: 'row-url.jpg' } } as CardItemLike
    expect(getCardImages(item)).toEqual([])
    expect(getCardImages({ images: [{ url: 'u.jpg' }, { path: 'p.jpg' }, ''] } as CardItemLike)).toEqual(['u.jpg', 'p.jpg'])
  })

  it('returns an empty list for a missing item', () => {
    expect(getCardImages(null)).toEqual([])
    expect(getCardImages(undefined)).toEqual([])
  })
})
