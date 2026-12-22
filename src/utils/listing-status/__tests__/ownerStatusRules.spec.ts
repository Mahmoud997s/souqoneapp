import { buildSectionOwnerActions, type OwnerStatusSection } from '../ownerStatusCommands'
import { OWNER_STATUS_TARGET } from '../../listing-detail/ownerActionMatrix'
import type { ListingStatus } from '../../listing-detail/listingStatus'
import { DEAL_TYPE_BY_SECTION } from '../../../constants/options/dealType'

/**
 * A copy of the server's owner transition table (souqOneOm main 2c95e8a,
 * apps/api/src/common/listing-status/owner-status-policy.ts). The matrix may offer only moves
 * listed here, and must offer every listed move out of the listing's status.
 */
const SERVER_OWNER_TRANSITIONS: ReadonlyArray<{
  from: ListingStatus
  to: ListingStatus
  sections: readonly OwnerStatusSection[]
  dealTypes?: readonly string[]
}> = [
  { from: 'ACTIVE', to: 'ARCHIVED', sections: ['car', 'bus', 'equipment', 'part', 'service'] },
  { from: 'ARCHIVED', to: 'ACTIVE', sections: ['car', 'bus', 'equipment', 'part', 'service'] },
  { from: 'DRAFT', to: 'ACTIVE', sections: ['car', 'bus', 'equipment'] },
  { from: 'ACTIVE', to: 'SOLD', sections: ['car', 'bus', 'equipment', 'part'], dealTypes: ['SALE'] },
  { from: 'ACTIVE', to: 'RENTED', sections: ['bus', 'equipment'], dealTypes: ['RENTAL'] },
  { from: 'RENTED', to: 'ACTIVE', sections: ['bus', 'equipment'], dealTypes: ['RENTAL'] },
]

const STATUSES: readonly ListingStatus[] = ['DRAFT', 'ACTIVE', 'SOLD', 'RENTED', 'ARCHIVED', 'SUSPENDED']

const SECTION_DEAL_TYPES: Record<OwnerStatusSection, readonly (string | undefined)[]> = {
  car: DEAL_TYPE_BY_SECTION.cars,
  bus: DEAL_TYPE_BY_SECTION.buses,
  equipment: DEAL_TYPE_BY_SECTION.equipment,
  part: DEAL_TYPE_BY_SECTION.parts,
  service: [undefined],
}

function serverAllows(section: OwnerStatusSection, from: ListingStatus, to: ListingStatus, dealType?: string) {
  return SERVER_OWNER_TRANSITIONS.some(
    (rule) =>
      rule.from === from &&
      rule.to === to &&
      rule.sections.includes(section) &&
      (!rule.dealTypes || (dealType !== undefined && rule.dealTypes.includes(dealType)))
  )
}

const cases = (Object.keys(SECTION_DEAL_TYPES) as OwnerStatusSection[]).flatMap((section) =>
  SECTION_DEAL_TYPES[section].flatMap((dealType) => STATUSES.map((status) => ({ section, dealType, status })))
)

describe('owner status actions mirror the server rules (every section x deal type x status)', () => {
  it.each(cases)('$section $dealType $status: only moves the server allows, and all of them', ({ section, dealType, status }) => {
    const targets = buildSectionOwnerActions(section, status, dealType)
      .filter((action) => action.id !== 'edit' && action.id !== 'delete')
      .map((action) => OWNER_STATUS_TARGET[action.id])

    for (const target of targets) {
      expect(target && serverAllows(section, status, target, dealType)).toBe(true)
    }
    for (const to of STATUSES) {
      if (serverAllows(section, status, to, dealType)) expect(targets).toContain(to)
    }
  })

  it.each(cases)('$section $dealType $status: delete always, edit unless the server refuses edits', ({ section, dealType, status }) => {
    const ids = buildSectionOwnerActions(section, status, dealType).map((action) => action.id)
    expect(ids).toContain('delete')
    const editRefused = section !== 'service' && (status === 'SOLD' || status === 'SUSPENDED')
    expect(ids.includes('edit')).toBe(!editRefused)
  })
})

describe('the WANTED listing stops its search with one name in every section', () => {
  it.each(['car', 'equipment', 'part'] as const)('%s: ACTIVE WANTED offers only «إيقاف البحث», ARCHIVED offers «استعادة»', (section) => {
    const active = buildSectionOwnerActions(section, 'ACTIVE', 'WANTED').filter((a) => a.id !== 'edit' && a.id !== 'delete')
    expect(active.map((a) => [a.id, a.label])).toEqual([['stopSearch', 'إيقاف البحث']])
    const archived = buildSectionOwnerActions(section, 'ARCHIVED', 'WANTED').filter((a) => a.id !== 'edit' && a.id !== 'delete')
    expect(archived.map((a) => [a.id, a.label])).toEqual([['restore', 'استعادة']])
  })
})

describe('parts and services labels', () => {
  it('a part for sale offers «تعليم كمباع» and «أرشفة»; a sold part offers delete only', () => {
    expect(buildSectionOwnerActions('part', 'ACTIVE', 'SALE').map((a) => a.label)).toEqual(['تعديل', 'تعليم كمباع', 'أرشفة', 'حذف'])
    expect(buildSectionOwnerActions('part', 'SOLD', 'SALE').map((a) => a.id)).toEqual(['delete'])
  })

  it('an archived service is republished with «إعادة نشر»', () => {
    const restore = buildSectionOwnerActions('service', 'ARCHIVED', undefined).find((a) => a.id === 'restore')
    expect(restore?.label).toBe('إعادة نشر')
    expect(buildSectionOwnerActions('service', 'ACTIVE', undefined).map((a) => a.id)).toEqual(['edit', 'archive', 'delete'])
  })

  it('a deal type outside the section reads as no deal type', () => {
    expect(buildSectionOwnerActions('part', 'ACTIVE', 'RENTAL').map((a) => a.id)).toEqual(['edit', 'archive', 'delete'])
    expect(buildSectionOwnerActions('car', 'ACTIVE', 'BOGUS')).toEqual([])
  })
})
