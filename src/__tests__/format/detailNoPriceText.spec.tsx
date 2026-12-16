import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { PRICE_ON_REQUEST } from '../../utils/numberFormat'
import { mapEquipmentDetail } from '../../utils/listing-detail/mapEquipmentDetail'
import { mapOperatorDetail } from '../../utils/listing-detail/mapOperatorDetail'
import { mapPartDetailViewModel } from '../../screens/parts/mappers/partDetailViewModel'
import { formatServicePrice } from '../../screens/services/utils/serviceFormatters'
import { OperatorRatesCard } from '../../components/operators/detail/OperatorRatesCard'
import { makeEquipmentDetail } from '../helpers/typedFixtures'

/**
 * Cleanup plan F2b (no-price text): a listing with no usable price shows the same text on
 * every detail page as on the cards: PRICE_ON_REQUEST ("تواصل للسعر").
 * Before this, equipment and operator pages said "السعر عند التواصل" and the service page
 * said "تواصل لمعرفة السعر".
 */
const ROOT = path.resolve(__dirname, '../../..')
const OLD_TEXTS = ['السعر عند التواصل', 'تواصل لمعرفة السعر']

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return entry.name === '__tests__' || entry.name === '_parked' ? [] : sourceFiles(full)
    }
    return /\.(ts|tsx)$/.test(entry.name) && !/\.spec\.tsx?$/.test(entry.name) ? [full] : []
  })
}

describe('one no-price text on detail pages (F2b)', () => {
  it('equipment for sale with no price shows the card text', () => {
    const vm = mapEquipmentDetail(makeEquipmentDetail({ id: 'e1', title: 'x', price: 0, dealType: 'SALE' }))
    expect(vm.price.fullPriceLabel).toBe(PRICE_ON_REQUEST)
  })

  it('equipment for rent with no rates shows the card text', () => {
    const vm = mapEquipmentDetail(makeEquipmentDetail({ id: 'e2', title: 'x', dealType: 'RENTAL' }))
    expect(vm.price.fullPriceLabel).toBe(PRICE_ON_REQUEST)
  })

  it('operator with no rates shows the card text', () => {
    const vm = mapOperatorDetail({ id: 'o1', dailyRate: 0, hourlyRate: null } as never)
    expect(vm.rates.primaryLabel).toBe(PRICE_ON_REQUEST)
  })

  it('operator rates box with no rates shows the card text', async () => {
    await render(
      <OperatorRatesCard
        rates={{ currency: 'ر.ع', isNegotiable: false, primaryLabel: PRICE_ON_REQUEST, hasAnyRate: false }}
      />
    )
    expect(screen.getByText(PRICE_ON_REQUEST)).toBeTruthy()
  })

  it('service with no price shows the card text', () => {
    expect(formatServicePrice(null, null, null).amountLabel).toBe(PRICE_ON_REQUEST)
  })

  it('part with no price shows the card text', () => {
    expect(mapPartDetailViewModel({ id: 'p1', price: null }).price.fullPriceLabel).toBe(PRICE_ON_REQUEST)
  })

  it('no live source file still writes the old no-price texts', () => {
    const hits = sourceFiles(path.join(ROOT, 'src'))
      .concat(sourceFiles(path.join(ROOT, 'app')))
      .filter((file) => {
        const text = fs.readFileSync(file, 'utf8')
        return OLD_TEXTS.some((old) => text.includes(old))
      })
      .map((file) => path.relative(ROOT, file))
    expect(hits).toEqual([])
  })
})
