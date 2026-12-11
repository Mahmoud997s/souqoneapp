import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import { mapPartToCard } from '../../utils/mappers'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

type CardComponent = React.ComponentType<{ item: never; onPress: () => void; fullWidth: boolean }>

const cards: Array<[string, CardComponent]> = [
  ['CarCard', CarCard as unknown as CardComponent],
  ['BusCard', BusCard as unknown as CardComponent],
  ['EquipCard', EquipCard as unknown as CardComponent],
  ['PartCard', PartCard as unknown as CardComponent],
  ['ServiceCard', ServiceCard as unknown as CardComponent],
]

async function shownImages(Card: CardComponent, item: Record<string, unknown>): Promise<unknown> {
  const { props } = await capture(<Card item={item as never} onPress={noop} fullWidth />)
  return (props as Record<string, unknown>).displayImages
}

describe('Every card reads its images in the same order', () => {
  it.each(cards)('%s shows `item.images` before `raw.images`', async (_name, Card) => {
    const item = {
      id: 'x1',
      title: 'إعلان',
      images: ['https://img.test/item.jpg'],
      raw: { id: 'x1', images: [{ url: 'https://img.test/raw.jpg' }] },
    }
    expect(await shownImages(Card, item)).toEqual(['https://img.test/item.jpg'])
  })

  it('a mapped part card shows the images its mapper extracted, in server order', async () => {
    const row = {
      id: 'p1',
      title: 'فلتر',
      price: 5,
      images: [{ url: 'https://img.test/1.jpg' }, 'https://img.test/2.jpg', { path: 'https://img.test/3.jpg' }],
    }
    const mapped = mapPartToCard(row)
    expect(await shownImages(PartCard as unknown as CardComponent, mapped as never)).toEqual(mapped.images)
  })

  it('a raw part row (no mapper) shows its own images, in server order', async () => {
    const row = { id: 'p2', title: 'فلتر', images: [{ url: 'https://img.test/a.jpg' }, { url: 'https://img.test/b.jpg' }] }
    expect(await shownImages(PartCard as unknown as CardComponent, row)).toEqual([
      'https://img.test/a.jpg',
      'https://img.test/b.jpg',
    ])
  })
})
