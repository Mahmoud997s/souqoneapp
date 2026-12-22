/**
 * Contract test against the query rules of the backend (TASK 7).
 *
 * The backend (souqOneOm) writes what each list accepts, straight from its query rules, to
 * apps/api/contract-fixtures/query-contracts.json. This repo keeps a copy, and Mobile CI fails when
 * the copy differs from backend main. A filter, an option or a sort that the server would refuse
 * therefore fails here instead of giving the user an error screen.
 */
import backendContracts from './backend-query-contracts.json'
import { BUSES_QUERY_ALLOW_LIST } from '../../types/contracts/busesQuery'
import { CARS_QUERY_ALLOWED_KEYS } from '../../types/contracts/carsQuery'
import { EQUIPMENT_QUERY_ALLOW_LIST } from '../../types/contracts/equipmentQuery'
import { OPERATORS_QUERY_ALLOW_LIST } from '../../types/contracts/operatorsQuery'
import { PARTS_QUERY_ALLOW_LIST } from '../../types/contracts/partsQuery'
import { SERVICES_QUERY_ALLOWED_KEYS } from '../../types/contracts/servicesQuery'
import * as carOptions from '../../constants/filters'
import { AVAILABLE_EQUIPMENT, OPERATOR_ROLE_TABS } from '../../constants/operators'
import { EQUIPMENT_CATEGORIES } from '../../constants/equipment'
import * as partOptions from '../../constants/parts'
import { COMMON_SPECIALIZATIONS, PROVIDER_TYPES, SERVICE_TYPES } from '../../constants/services'
import { getDealTypeOptions } from '../../constants/options/dealType'
import * as busOptions from '../../components/filters/BusFilterBottomSheet'
import * as equipmentOptions from '../../components/filters/EquipmentFilterBottomSheet'
import { OPERATOR_SORT_OPTIONS } from '../../components/filters/OperatorsFilterBottomSheet'
import { FEATURED_SPECIALIZATIONS } from '../../components/services/ServicesVisualFilters'
import { buildBusesQueryParams } from '../../utils/browse-filters/busesBrowseFilters'
import { buildCarsQueryParams } from '../../utils/browse-filters/carsBrowseFilters'
import {
  buildEquipmentQueryParams,
  EQUIPMENT_HOURS_RANGES,
  EQUIPMENT_PRICE_RANGES,
  EQUIPMENT_YEAR_RANGES,
} from '../../utils/browse-filters/equipmentBrowseFilters'
import { buildOperatorQueryParams } from '../../utils/browse-filters/operatorsBrowseFilters'
import { buildPartsQueryParams } from '../../utils/browse-filters/partsBrowseFilters'
import { buildServicesQueryParams } from '../../utils/browse-filters/servicesBrowseFilters'
import { buildSearchCountProbeParams, EMPTY_SEARCH_FILTER_DRAFT, SEARCH_DEAL_TYPE_OPTIONS } from '../../screens/search/components/SearchFiltersSheet'
import { searchConditionOptions } from '../../screens/search/searchConditions'
import { SEARCH_SORT_OPTIONS } from '../../screens/search/SearchScreen'
import { SEARCH_ENTITY_TYPES, SEARCH_TYPES } from '../../screens/search/searchTypes'

interface QueryRule {
  kind: string
  values?: string[]
  list?: boolean
  min?: number
  max?: number
  maxLength?: number
}

type Section = keyof typeof backendContracts

const rulesOf = (section: Section): Record<string, QueryRule> => backendContracts[section]

/** The backend's own reading of a query value, as query-params.ts there writes it down. */
function accepts(rule: QueryRule, value: unknown): boolean {
  const text = String(value)
  switch (rule.kind) {
    case 'choice': {
      const asked = Array.isArray(value) ? value.map(String) : rule.list ? text.split(',') : [text]
      return asked.every((choice) => rule.values?.includes(choice))
    }
    case 'boolean':
      return text === 'true' || text === 'false'
    case 'integer':
    case 'number': {
      const amount = Number(text)
      return Number.isFinite(amount) && (rule.kind === 'number' || Number.isInteger(amount)) &&
        amount >= (rule.min ?? -Infinity) && amount <= (rule.max ?? Infinity)
    }
    case 'text':
      return text.length <= (rule.maxLength ?? Infinity)
    default:
      throw new Error(`The backend has a new kind of rule: ${rule.kind}`)
  }
}

/** What the server would answer 400 to, as `field=value`. */
function refusedBy(section: Section, params: object): string[] {
  const rules = rulesOf(section)
  return Object.entries(params)
    .filter(([field, value]) => value !== undefined && !(rules[field] && accepts(rules[field], value)))
    .map(([field, value]) => `${field}=${String(value)}`)
}

const LOCATION = { governorateId: 1, wilayaId: 10 }
const values = <Value,>(options: ReadonlyArray<{ value: Value }>) => options.map(({ value }) => value)
const ids = <Id,>(options: ReadonlyArray<{ id: Id }>) => options.map(({ id }) => id)

/** One query per option of every filter the section's screen offers. */
const QUERIES: [Section, object[]][] = [
  ['cars', [
    ...values(carOptions.CAR_DEAL_TYPE_OPTIONS).map((dealType) => buildCarsQueryParams({ dealType })),
    ...values(carOptions.CONDITIONS).map((condition) => buildCarsQueryParams({ condition })),
    ...values(carOptions.BODY_TYPES).map((bodyType) => buildCarsQueryParams({ bodyType })),
    ...values(carOptions.DRIVE_TYPES).map((driveType) => buildCarsQueryParams({ driveType })),
    ...values(carOptions.FUEL_TYPES).map((fuelType) => buildCarsQueryParams({ fuelType })),
    ...values(carOptions.TRANSMISSION_TYPES).map((transmission) => buildCarsQueryParams({ transmission })),
    ...carOptions.SORT_OPTIONS.map(({ sortBy, sortOrder }) => buildCarsQueryParams({ sortBy, sortOrder })),
    buildCarsQueryParams({ ...LOCATION, make: 'Toyota', model: 'Camry', trim: 'GLX', yearMin: '1990', yearMax: '2027', priceMin: '0', priceMax: '1.5', mileageMin: '0', mileageMax: '500000' }, 'كامري'),
  ]],
  ['buses', [
    ...busOptions.BUS_DEAL_FILTER_OPTIONS.map(({ dealType, hasContract }) => buildBusesQueryParams({ dealType, hasContract })),
    ...values(busOptions.BUS_TYPE_OPTIONS).map((busType) => buildBusesQueryParams({ busType })),
    ...values(busOptions.BUS_CONDITION_OPTIONS).map((condition) => buildBusesQueryParams({ condition })),
    ...values(busOptions.BUS_TRANSMISSION_OPTIONS).map((transmission) => buildBusesQueryParams({ transmission })),
    ...values(busOptions.BUS_FUEL_OPTIONS).map((fuelType) => buildBusesQueryParams({ fuelType })),
    ...values(busOptions.BUS_SORT_OPTIONS).map((sort) => buildBusesQueryParams({ sort })),
    ...busOptions.BUS_CAPACITY_OPTIONS.map(({ min }) => buildBusesQueryParams({ minCapacity: min })),
    buildBusesQueryParams({ ...LOCATION, make: 'Toyota', isPremium: true, minPrice: '0', maxPrice: '100000', yearMin: '1990', yearMax: '2027', maxCapacity: 100 }, 'كوستر'),
  ]],
  ['equipment', [
    ...values(equipmentOptions.EQUIPMENT_DEAL_FILTER_OPTIONS).map((dealType) => buildEquipmentQueryParams({ dealType })),
    ...values(equipmentOptions.CONDITION_OPTIONS).map((condition) => buildEquipmentQueryParams({ condition })),
    ...values(equipmentOptions.EQUIPMENT_SORT_OPTIONS).map((sortBy) => buildEquipmentQueryParams({ sortBy })),
    ...EQUIPMENT_CATEGORIES.map(({ key }) => buildEquipmentQueryParams({ equipmentType: key })),
    ...EQUIPMENT_PRICE_RANGES.map(({ min, max }) => buildEquipmentQueryParams({ priceMin: min, priceMax: max })),
    ...EQUIPMENT_YEAR_RANGES.map(({ min, max }) => buildEquipmentQueryParams({ yearMin: min, yearMax: max })),
    ...EQUIPMENT_HOURS_RANGES.map(({ min, max }) => buildEquipmentQueryParams({ hoursMin: min, hoursMax: max })),
    buildEquipmentQueryParams({ ...LOCATION, make: 'Komatsu', model: 'PC200' }, 'حفار'),
  ]],
  ['operators', [
    ...ids(OPERATOR_ROLE_TABS).map((operatorType) => buildOperatorQueryParams('', { operatorType })),
    ...ids(AVAILABLE_EQUIPMENT).map((equipmentType) => buildOperatorQueryParams('', { equipmentType })),
    ...ids(OPERATOR_SORT_OPTIONS).map((sortBy) => buildOperatorQueryParams('', { sortBy })),
    buildOperatorQueryParams('سائق', { ...LOCATION, availableNow: true, isPriceNegotiable: true, dailyRateMin: 0, dailyRateMax: 200, minExperience: 0, maxExperience: 30 }),
  ]],
  ['parts', [
    ...getDealTypeOptions('parts').map(({ value }) => buildPartsQueryParams({ dealType: value })),
    ...ids(partOptions.PART_CATEGORIES).map((category) => buildPartsQueryParams({ category })),
    ...ids(partOptions.PART_CONDITIONS).map((condition) => buildPartsQueryParams({ condition })),
    ...values(partOptions.PART_ORIGINALITY_OPTIONS).map((isOriginal) => buildPartsQueryParams({ isOriginal })),
    ...values(partOptions.PART_WARRANTY_OPTIONS).map((hasWarranty) => buildPartsQueryParams({ hasWarranty })),
    ...ids(partOptions.VEHICLE_TYPE_FILTER_OPTIONS).map((compatibleVehicleType) => buildPartsQueryParams({ compatibleVehicleType })),
    ...partOptions.PARTS_SORT_OPTIONS.map(({ sortBy, sortOrder }) => buildPartsQueryParams({ sortBy, sortOrder })),
    buildPartsQueryParams({ ...LOCATION, make: 'Fiat', partNumber: 'OP-629/7', priceMin: '0', priceMax: '1.5' }, 'فلتر'),
  ]],
  ['services', [
    ...ids(SERVICE_TYPES).map((serviceType) => buildServicesQueryParams({ serviceType })),
    ...ids(PROVIDER_TYPES).map((providerType) => buildServicesQueryParams({ providerType })),
    ...Object.values(COMMON_SPECIALIZATIONS).map((specializations) => buildServicesQueryParams({ specializations })),
    ...ids(FEATURED_SPECIALIZATIONS).map((specialization) => buildServicesQueryParams({ specializations: [specialization] })),
    buildServicesQueryParams({ ...LOCATION, isHomeService: true, isOpenNow: true, latitude: 23.6, longitude: 58.5, radiusKm: 10 }, 'سطحة'),
  ]],
  ['search', SEARCH_ENTITY_TYPES.flatMap((type) => {
    const category = SEARCH_TYPES[type].tabId
    const probe = (draft: Partial<typeof EMPTY_SEARCH_FILTER_DRAFT>) =>
      buildSearchCountProbeParams({ ...EMPTY_SEARCH_FILTER_DRAFT, ...draft }, { category, q: 'تويوتا' }) ?? {}
    return [
      ...searchConditionOptions(category).map(({ value }) => probe({ condition: value })),
      ...SEARCH_DEAL_TYPE_OPTIONS.map(({ value }) => probe({ dealType: value })),
      ...ids(SEARCH_SORT_OPTIONS).map((sortBy) => ({ sortBy })),
      probe({ minPrice: '0', maxPrice: '1.5', governorateId: '1', wilayaId: '10', availableNow: true }),
    ]
  })],
]

const ALLOWED_KEYS: [Section, readonly string[]][] = [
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
  ] satisfies [string, Section, object, string[]][])('the check catches %s', (_case, section, params, refused) => {
    expect(refusedBy(section, params)).toEqual(refused)
  })
})
