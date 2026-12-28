import { mapBusDetail } from '../data/mappers/mapBusDetail'
import { mapCarDetail } from '../data/mappers/mapCarDetail'
import { mapEquipmentDetail } from '../data/mappers/mapEquipmentDetail'
import { mapOperatorDetail } from '../data/mappers/mapOperatorDetail'
import { mapPartDetailViewModel } from '../data/mappers/mapPartDetail'
import { mapServiceDetailViewModel } from '../data/mappers/mapServiceDetail'
import { buildDetailPage } from '../model/buildDetailPage'
import { busContent } from '../model/sections/busContent'
import { carContent } from '../model/sections/carContent'
import { equipmentContent } from '../model/sections/equipmentContent'
import { operatorContent } from '../model/sections/operatorContent'
import { partContent } from '../model/sections/partContent'
import { serviceContent } from '../model/sections/serviceContent'
import type { SectionContent } from '../model/sectionContent.types'
import { carRow } from './carFixture'
import { BUS, EQUIPMENT, OPERATOR, PART, SERVICE } from './sectionFixtures'

/** Before the bus's contract ends, so the fixtures read the same in any year. */
const NOW = new Date('2026-12-24T12:00:00.000Z')
const PLACE = { governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat', isActive: true } }

type Status = 'ACTIVE' | 'SOLD' | 'ARCHIVED'

function car(dealType: 'SALE' | 'RENTAL' | 'WANTED', status: Status): SectionContent {
  const raw = carRow({ dealType, status })
  return carContent(mapCarDetail(raw), raw)
}

function bus(dealType: 'SALE' | 'RENTAL', status: Status): SectionContent {
  const raw = { ...BUS, ...PLACE, dealType, status }
  return busContent(mapBusDetail(raw, { isAuthenticated: true, now: NOW }), raw, NOW)
}

function equipment(dealType: 'SALE' | 'RENTAL' | 'WANTED', status: Status): SectionContent {
  const raw = { ...EQUIPMENT, ...PLACE, dealType, status }
  return equipmentContent(mapEquipmentDetail(raw), raw)
}

function part(dealType: 'SALE' | 'WANTED', status: Status): SectionContent {
  const raw = { ...PART, ...PLACE, dealType, status }
  return partContent(mapPartDetailViewModel(raw), raw)
}

function service(status: Status): SectionContent {
  const raw = { ...SERVICE, status }
  return serviceContent(mapServiceDetailViewModel(raw), raw)
}

function operator(status: Status): SectionContent {
  const raw = { ...OPERATOR, status }
  return operatorContent(mapOperatorDetail(raw), raw)
}

/** What each kind of ad says between its summary and the people. */
const CASES: [string, (status: Status) => SectionContent, string][] = [
  ['a car for sale', (s) => car('SALE', s), 'facts description specs features location'],
  ['a car for rent', (s) => car('RENTAL', s), 'facts description specs rental features location'],
  ['a wanted car', (s) => car('WANTED', s), 'facts description specs features location'],
  ['a bus sold with its contract', (s) => bus('SALE', s), 'facts description specs contract features location'],
  ['a bus for rent', (s) => bus('RENTAL', s), 'facts description specs rental features location'],
  ['equipment for sale', (s) => equipment('SALE', s), 'facts description specs location'],
  ['equipment for rent', (s) => equipment('RENTAL', s), 'facts description specs rental location'],
  ['wanted equipment', (s) => equipment('WANTED', s), 'facts description specs wanted location'],
  ['a part for sale', (s) => part('SALE', s), 'facts description specs features location'],
  ['a wanted part', (s) => part('WANTED', s), 'facts description specs features location'],
  ['a service', service, 'description specs features schedule website location'],
]

function pageOf(content: SectionContent, role: 'visitor' | 'owner') {
  return buildDetailPage(content, role === 'owner' ? content.seller.id : 'someone-else', NOW)
}

const cardsOf = (content: SectionContent, role: 'visitor' | 'owner') =>
  pageOf(content, role)?.blocks.map((block) => block.kind).join(' ')

describe('the cards of every section', () => {
  it.each(CASES)('%s: a visitor and its owner', (_name, contentOf, middle) => {
    expect(cardsOf(contentOf('ACTIVE'), 'visitor')).toBe(`summary ${middle} seller rating similar safety`)
    expect(cardsOf(contentOf('ACTIVE'), 'owner')).toBe(`ownerStrip summary ${middle} rating similar safety`)
  })

  it('an operator: a visitor and the owner', () => {
    const own = 'availability description certificates rates reviews'
    expect(cardsOf(operator('ACTIVE'), 'visitor')).toBe(`profile ${own} rating location similar safety`)
    expect(cardsOf(operator('ACTIVE'), 'owner')).toBe(`profile ownerStrip ${own} location similar safety`)
    expect(cardsOf(operator('ARCHIVED'), 'owner')).toBe(`notice profile ownerStrip ${own} location similar safety`)
  })

  it.each([...CASES, ['an operator', operator, ''] as const])('%s: closed or taken down', (_name, contentOf) => {
    const sold = pageOf(contentOf('SOLD'), 'visitor')
    expect(sold?.bar).toBe('closed')
    expect(pageOf(contentOf('ARCHIVED'), 'visitor')).toBeNull()
    expect(pageOf(contentOf('ARCHIVED'), 'owner')?.bar).toBe('owner')
  })
})
