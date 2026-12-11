/**
 * The parts card shows what mapPartToCard put on the flat card item. It does not go back to the
 * server row in `item.raw` for the category, condition, part number, fit, warranty or status.
 *
 * Each case renders the mapper output twice: once as the app hands it today, and once with
 * `raw` taken away. Both must hand ListingCardBase exactly the same props.
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { PartCard } from '../../components/parts/PartCard'
import { mapPartToCard } from '../../utils/mappers'
import { areCardItemsEqual } from '../../utils/cardMemoComparison'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }
const seller = { id: 'u1', username: 'seller_one', isVerified: true }
const apiImages = [{ id: 'i0', url: 'https://img.test/0.jpg', order: 0 }]

/** A spare part row as the backend sends it (SparePart fields only). */
const usedPartRow = {
  id: 'p1', title: 'مضخة وقود', price: '35.500', currency: 'OMR', isPriceNegotiable: true,
  partCategory: 'ENGINE', condition: 'used', isOriginal: true, partNumber: '23221-0E010',
  compatibleMakes: ['Toyota', 'Lexus'], compatibleModels: ['Camry', 'ES'], yearFrom: 2015, yearTo: 2020,
  hasWarranty: true, warrantyDuration: 'THREE_MONTHS', compatibleVehicleTypes: ['CAR'],
  status: 'SOLD', isPremium: true, governorateRef: muscat, images: apiImages, user: seller,
}
const commercialPartRow = {
  ...usedPartRow, id: 'p2', condition: null, isOriginal: false, compatibleModels: [], yearFrom: null,
  hasWarranty: false, warrantyDuration: null, compatibleVehicleTypes: ['BUS', 'EQUIPMENT'], status: 'ACTIVE',
  isPremium: false,
}

const withoutRaw = (item: UnifiedCardItem): UnifiedCardItem => ({ ...item, raw: undefined })
type Captured = {
  title: string
  status?: string
  isPriceNegotiable: boolean
  shareMessage: string
  pills: { key: string; label: string }[]
  badges: { key: string }[]
}

describe('PartCard reads the mapped item, not item.raw', () => {
  it.each([
    ['used original part', usedPartRow],
    ['commercial part with no condition', commercialPartRow],
  ] as const)('%s: same props with and without raw', async (_name, row) => {
    const mapped = mapPartToCard(row)
    const withRaw = await capture(<PartCard item={mapped} onPress={noop} fullWidth />)
    const flatOnly = await capture(<PartCard item={withoutRaw(mapped)} onPress={noop} fullWidth />)
    expect(flatOnly).toEqual(withRaw)
  })

  it('shows the category, part number, fit, warranty and status from the mapped item', async () => {
    const { props } = await capture(<PartCard item={withoutRaw(mapPartToCard(usedPartRow))} onPress={noop} />)
    const p = props as Captured
    expect(p.title).toBe('مضخة وقود')
    expect(p.pills.map((x) => x.key)).toEqual(['cat', 'partNo', 'makes', 'models', 'year', 'orig', 'warranty', 'vehTypes'])
    expect(p.pills.find((x) => x.key === 'partNo')?.label).toBe('23221-0E010')
    expect(p.pills.find((x) => x.key === 'models')?.label).toBe('Camry، ES')
    expect(p.pills.find((x) => x.key === 'year')?.label).toBe('2015 - 2020')
    expect(p.badges.map((b) => b.key)).toContain('used')
    expect(p.status).toBe('SOLD')
    expect(p.isPriceNegotiable).toBe(true)
    expect(p.shareMessage).toContain('/p1')
  })

  it('shows the commercial badge when the part has no condition', async () => {
    const { props } = await capture(<PartCard item={withoutRaw(mapPartToCard(commercialPartRow))} onPress={noop} />)
    const p = props as Captured
    expect(p.badges.map((b) => b.key)).toContain('commercial')
    expect(p.pills.map((x) => x.key)).not.toContain('models')
    expect(p.pills.map((x) => x.key)).not.toContain('warranty')
  })
})

describe('mapPartToCard puts the part details on the flat item', () => {
  it('copies the fit and warranty fields and keeps the condition as the server code', () => {
    const card = mapPartToCard(usedPartRow)
    expect(card).toMatchObject({
      condition: 'USED',
      partCategory: 'ENGINE',
      isOriginal: true,
      partNumber: '23221-0E010',
      compatibleMakes: ['Toyota', 'Lexus'],
      compatibleModelsText: 'Camry، ES',
      yearFrom: 2015,
      yearTo: 2020,
      hasWarranty: true,
      warrantyDuration: 'THREE_MONTHS',
      compatibleVehicleTypes: ['CAR'],
      status: 'SOLD',
    })
  })

  it('a card mapped twice from the same row still counts as unchanged for the memo', () => {
    const fromRow = { ...usedPartRow, compatibleMakes: undefined, brand: 'Kia' }
    expect(areCardItemsEqual(mapPartToCard(fromRow), mapPartToCard({ ...fromRow }))).toBe(true)
  })
})
