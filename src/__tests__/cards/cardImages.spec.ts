import { CardItemLike, getCardImages } from '../../utils/cardItemHelpers'

type Loose = Record<string, unknown>

type ImageEntry = string | { url?: string; path?: string } | null

/**
 * Copy of the image expression each card used before the shared helper.
 * `rawFirst` mirrors PartCard; `serviceRaw` mirrors ServiceCard's `item.raw || {}`.
 */
function legacyImages(
  item: Loose,
  { rawFirst = false, serviceRaw = false }: { rawFirst?: boolean; serviceRaw?: boolean } = {},
): string[] {
  const rawData = (item.raw || (serviceRaw ? {} : item)) as Loose
  const itemImages = item.images as ImageEntry[] | undefined
  const rawImagesList = rawData.images as ImageEntry[] | undefined
  const first = rawFirst ? rawImagesList : itemImages
  const second = rawFirst ? itemImages : rawImagesList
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

interface Case {
  description: string
  input: Loose
  expected: string[]
  expectedRawFirst: string[]
}

const cases: Case[] = [
  {
    description: 'string list on item',
    input: { images: ['a.jpg', 'b.jpg'] },
    expected: ['a.jpg', 'b.jpg'],
    expectedRawFirst: ['a.jpg', 'b.jpg'],
  },
  {
    description: 'object list with url and path entries',
    input: { images: [{ url: 'u.jpg' }, { path: 'p.jpg' }, { url: '', path: 'q.jpg' }] },
    expected: ['u.jpg', 'p.jpg', 'q.jpg'],
    expectedRawFirst: ['u.jpg', 'p.jpg', 'q.jpg'],
  },
  {
    description: 'null, empty and blank entries are dropped',
    input: { images: [null, '', { url: '' }, {}, 'ok.jpg'] },
    expected: ['ok.jpg'],
    expectedRawFirst: ['ok.jpg'],
  },
  {
    description: 'empty item list falls back to raw list',
    input: { images: [], raw: { images: [{ url: 'raw.jpg' }] } },
    expected: ['raw.jpg'],
    expectedRawFirst: ['raw.jpg'],
  },
  {
    description: 'both lists present: order depends on rawFirst',
    input: { images: ['item.jpg'], raw: { images: ['raw.jpg'] } },
    expected: ['item.jpg'],
    expectedRawFirst: ['raw.jpg'],
  },
  {
    description: 'single imageUrl on item beats raw imageUrl',
    input: { imageUrl: 'item-url.jpg', raw: { imageUrl: 'raw-url.jpg' } },
    expected: ['item-url.jpg'],
    expectedRawFirst: ['item-url.jpg'],
  },
  {
    description: 'raw imageUrl beats item image',
    input: { image: 'item-image.jpg', raw: { imageUrl: 'raw-url.jpg' } },
    expected: ['raw-url.jpg'],
    expectedRawFirst: ['raw-url.jpg'],
  },
  {
    description: 'item image beats raw image',
    input: { image: 'item-image.jpg', raw: { image: 'raw-image.jpg' } },
    expected: ['item-image.jpg'],
    expectedRawFirst: ['item-image.jpg'],
  },
  {
    description: 'raw image is the last fallback',
    input: { raw: { image: 'raw-image.jpg' } },
    expected: ['raw-image.jpg'],
    expectedRawFirst: ['raw-image.jpg'],
  },
  {
    description: 'single object fallback reads url',
    input: { imageUrl: { url: 'obj.jpg' } },
    expected: ['obj.jpg'],
    expectedRawFirst: ['obj.jpg'],
  },
  {
    description: 'lists win over single fields',
    input: { imageUrl: 'single.jpg', raw: { images: ['list.jpg'] } },
    expected: ['list.jpg'],
    expectedRawFirst: ['list.jpg'],
  },
  {
    description: 'no images anywhere',
    input: { raw: { title: 'x' } },
    expected: [],
    expectedRawFirst: [],
  },
  {
    description: 'no raw, images on item only',
    input: { images: [{ url: 'only.jpg' }] },
    expected: ['only.jpg'],
    expectedRawFirst: ['only.jpg'],
  },
]

describe('getCardImages', () => {
  it.each(cases)('$description', ({ input, expected, expectedRawFirst }) => {
    const item = input as CardItemLike
    expect(getCardImages(item)).toEqual(expected)
    expect(getCardImages(item, { rawFirst: true })).toEqual(expectedRawFirst)
  })

  it.each(cases)('matches the legacy card expression: $description', ({ input }) => {
    const item = input as CardItemLike
    expect(getCardImages(item)).toEqual(legacyImages(input))
    expect(getCardImages(item, { rawFirst: true })).toEqual(legacyImages(input, { rawFirst: true }))
    expect(getCardImages(item)).toEqual(legacyImages(input, { serviceRaw: true }))
  })

  it('returns an empty list for a missing item', () => {
    expect(getCardImages(null)).toEqual([])
    expect(getCardImages(undefined)).toEqual([])
  })
})
