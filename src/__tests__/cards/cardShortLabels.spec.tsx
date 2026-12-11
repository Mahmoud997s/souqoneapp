/**
 * Short words in the card pills (his pick on Dec 11): the full names stay on the listing page and
 * in the forms; the card uses a short name so three pills fit on one line without "...".
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import { PART_CATEGORIES } from '../../constants/parts'
import { PROVIDER_TYPES, SERVICE_TYPES } from '../../constants/services'
import {
  CARD_PART_CATEGORY_SHORT,
  CARD_PROVIDER_TYPE_SHORT,
  CARD_SERVICE_TYPE_SHORT,
} from '../../constants/cardShortLabels'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

const MAX_SHORT = 14

async function pillLabels(element: React.ReactElement): Promise<string[]> {
  const { props } = await capture(element)
  return ((props as { pills?: { label: string }[] }).pills ?? []).map((p) => p.label)
}

describe('short card names cover every code and stay short', () => {
  it.each([
    ['part categories', PART_CATEGORIES.map((c) => c.id), CARD_PART_CATEGORY_SHORT],
    ['service types', SERVICE_TYPES.map((t) => t.id), CARD_SERVICE_TYPE_SHORT],
    ['provider types', PROVIDER_TYPES.map((t) => t.id), CARD_PROVIDER_TYPE_SHORT],
  ])('%s', (_name, ids, map) => {
    expect(Object.keys(map).sort()).toEqual([...ids].sort())
    for (const label of Object.values(map)) {
      expect(label.length).toBeGreaterThan(0)
      expect(label.length).toBeLessThanOrEqual(MAX_SHORT)
    }
  })
})

describe('the cards use the short names', () => {
  const part = (o: Partial<UnifiedCardItem>): UnifiedCardItem => ({ id: 'p1', title: 'زيت', images: [], ...o })
  const service = (o: Partial<UnifiedCardItem>): UnifiedCardItem => ({ id: 's1', title: 'ورشة', images: [], ...o })

  it('part: original or commercial, then the short category', async () => {
    expect(await pillLabels(<PartCard item={part({ isOriginal: false, partCategory: 'OILS' })} onPress={noop} />)).toEqual([
      'تجاري',
      'زيوت',
    ])
    expect(await pillLabels(<PartCard item={part({ isOriginal: true, partCategory: 'ENGINE' })} onPress={noop} />)).toEqual([
      'أصلي',
      'محرك',
    ])
  })

  it('part: an unknown category code still shows as given', async () => {
    expect(await pillLabels(<PartCard item={part({ partCategory: 'NEW_CODE' })} onPress={noop} />)).toEqual(['NEW_CODE'])
  })

  it('service: short service type and short provider type', async () => {
    expect(
      await pillLabels(
        <ServiceCard item={service({ serviceType: 'BODYWORK', providerType: 'COMPANY' })} onPress={noop} />,
      ),
    ).toEqual(['سمكرة ودهان', 'مركز معتمد'])
  })
})
