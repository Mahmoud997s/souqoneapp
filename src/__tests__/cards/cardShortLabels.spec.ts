/**
 * Short words in the card pills (his pick on Dec 11): the full names stay on the listing page and
 * in the forms; the card uses a short name so three pills fit on one line without "...".
 */
import { getCardModel } from '../../components/cards/model/cardModel'
import { PART_CATEGORIES } from '../../constants/parts'
import { PROVIDER_TYPES, SERVICE_TYPES } from '../../constants/services'
import {
  CARD_PART_CATEGORY_SHORT,
  CARD_PROVIDER_TYPE_SHORT,
  CARD_SERVICE_TYPE_SHORT,
} from '../../constants/cardShortLabels'
import { mapPartToCard, mapServiceToCard } from '../../utils/mappers'

const MAX_SHORT = 14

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
  it.each([
    ['a part', mapPartToCard({ id: 'p1', partCategory: 'OILS' }), ['زيوت']],
    ['a part whose category the app does not know yet', mapPartToCard({ id: 'p1', partCategory: 'NEW_CODE' }), ['NEW_CODE']],
    ['a service', mapServiceToCard({ id: 's1', serviceType: 'BODYWORK', providerType: 'COMPANY' }), ['سمكرة ودهان', 'مركز معتمد']],
  ])('%s', (_case, item, words) => {
    expect(getCardModel(item).specs.map((spec) => spec.label)).toEqual(words)
  })
})
