/**
 * Contract test against the query rules of the backend (TASK 7).
 *
 * The backend (souqOneOm) writes what each list accepts, straight from its query rules, to
 * apps/api/contract-fixtures/query-contracts.json. This repo keeps a copy, and Mobile CI fails when
 * the copy differs from backend main. A filter, an option or a sort that the server would refuse
 * therefore fails here instead of giving the user an error screen.
 */
import { refusedBy, rulesOf, type ContractSection } from '../helpers/backendContract'
import { BUSES_QUERY_ALLOW_LIST } from '../../types/contracts/busesQuery'
import { CARS_QUERY_ALLOWED_KEYS } from '../../types/contracts/carsQuery'
import { EQUIPMENT_QUERY_ALLOW_LIST } from '../../types/contracts/equipmentQuery'
import { OPERATORS_QUERY_ALLOW_LIST } from '../../types/contracts/operatorsQuery'
import { PARTS_QUERY_ALLOW_LIST } from '../../types/contracts/partsQuery'
import { SERVICES_QUERY_ALLOWED_KEYS } from '../../types/contracts/servicesQuery'
import { toAllQuery } from '../../features/search/api/allRequest'
import { ALL_SECTION } from '../../features/search/model/allSection'

/** «all»: one question per option of every filter and order. The sections' own are in the browse page's tests. */
// Not a hook here: «all» offers the same lists whatever is chosen.
const { useOptions: listsOf } = ALL_SECTION
const options = listsOf({})
const ask = (filters: object, sort: string | null = null) => toAllQuery({ text: 'تويوتا', filters, sort })
const QUERIES: [ContractSection, object[]][] = [
  ['search', [
    ...options.condition!.options.map(({ value }) => ask({ condition: value })),
    ...options.deal!.options.map(({ value }) => ask({ deal: value })),
    ...(ALL_SECTION.sorts ?? []).map(({ id }) => ask({}, id)),
    ask({ price: [0, 1.5], governorate: { id: 1, name: 'مسقط' }, wilaya: { id: 10, name: 'السيب' } }),
  ]],
]

const ALLOWED_KEYS: [ContractSection, readonly string[]][] = [
  ['cars', CARS_QUERY_ALLOWED_KEYS],
  ['buses', BUSES_QUERY_ALLOW_LIST],
  ['equipment', EQUIPMENT_QUERY_ALLOW_LIST],
  ['operators', OPERATORS_QUERY_ALLOW_LIST],
  ['parts', PARTS_QUERY_ALLOW_LIST],
  ['services', SERVICES_QUERY_ALLOWED_KEYS],
]

describe('the app asks each list only for what the backend accepts', () => {
  it.each(ALLOWED_KEYS)('%s: every key the app may send', (section, keys) => {
    expect(keys.filter((key) => !(key in rulesOf(section)))).toEqual([])
  })

  it.each(QUERIES)('%s: every filter option and sort on the screen', (section, queries) => {
    expect(queries.flatMap((params) => refusedBy(section, params))).toEqual([])
  })

  it.each([
    ['an option the backend does not have', 'cars', { driveType: 'TWO_WD' }, ['driveType=TWO_WD']],
    ['an Arabic name in place of its code', 'services', { specializations: ['تغيير زيت وفلاتر'] }, ['specializations=تغيير زيت وفلاتر']],
    ['one wrong value in a list', 'cars', { conditions: 'USED,BROKEN' }, ['conditions=USED,BROKEN']],
    ['a key the backend does not know', 'parts', { colour: 'red' }, ['colour=red']],
    ['a number out of range', 'equipment', { yearMin: 1899 }, ['yearMin=1899']],
    ['a decimal where a whole number goes', 'cars', { mileageMin: 1.5 }, ['mileageMin=1.5']],
  ] satisfies [string, ContractSection, object, string[]][])('the check catches %s', (_case, section, params, refused) => {
    expect(refusedBy(section, params)).toEqual(refused)
  })
})
