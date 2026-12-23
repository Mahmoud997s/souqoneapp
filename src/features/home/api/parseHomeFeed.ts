import { logWarn } from '../../../utils/safeLog'
import { mapHomeCard } from '../utils/homeCardMapping'
import {
  HOME_FEED_CONTRACT_VERSION,
  HOME_FEED_ENTITY_TYPES,
  HOME_FEED_LOCATION_SOURCES,
  type HomeFeedCardItem,
  type HomeFeedListing,
  type HomeFeedLocation,
  type HomeFeedModules,
  type HomeFeedNewCount,
  type HomeFeedPage,
  type HomeFeedSection,
} from './homeFeedTypes'

/** The answer is not the home's contract: the home shows its error state instead of half a page. */
export class HomeFeedContractError extends Error {
  constructor(field: string) {
    super(`Home feed contract: ${field}`)
    this.name = 'HomeFeedContractError'
  }
}

type Fields = Record<string, unknown>

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isString = (value: unknown): value is string => typeof value === 'string'
const isNumber = (value: unknown): value is number => typeof value === 'number'
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

function isNullOr<T>(is: (value: unknown) => value is T): (value: unknown) => value is T | null {
  return (value): value is T | null => value === null || is(value)
}

function read<T>(from: Fields, field: string, is: (value: unknown) => value is T): T {
  const value = from[field]
  if (!is(value)) throw new HomeFeedContractError(field)
  return value
}

/** A card the section's mapper can't read would draw a hole in the list, so it is not a listing. */
function readListing(raw: unknown): HomeFeedListing | null {
  if (!isFields(raw) || !isString(raw.key) || !isString(raw.id) || !isFields(raw.card)) return null
  const entityType = HOME_FEED_ENTITY_TYPES.find((type) => type === raw.entityType)
  if (!entityType || !mapHomeCard(entityType, raw.card)) return null
  return { key: raw.key, entityType, id: raw.id, card: raw.card }
}

function readCardItem(raw: unknown): HomeFeedCardItem | null {
  const listing = readListing(raw)
  if (!listing || !isFields(raw) || raw.kind !== 'card') return null
  return { ...listing, kind: 'card' }
}

/** The server leaves the viewer's own ads out. The phone's copy from before it did, and an older server, still hold them. */
function isViewersOwn(raw: unknown): boolean {
  return isFields(raw) && isFields(raw.card) && raw.card.isOwn === true
}

/** One unreadable card is left out alone, named by its type and id; the rest of the page shows. */
function readEach<T>(raw: readonly unknown[], readOne: (one: unknown) => T | null): T[] {
  return raw.flatMap((one) => {
    if (isViewersOwn(one)) return []
    const readable = readOne(one)
    if (readable) return [readable]
    const { entityType, id } = isFields(one) ? one : {}
    logWarn('HomeFeed:UnreadableCard', `${String(entityType)}:${String(id)}`)
    return []
  })
}

function readModules(raw: unknown): HomeFeedModules | null {
  if (raw === null || raw === undefined) return null
  if (
    !isFields(raw) ||
    !Array.isArray(raw.nearbyServices) ||
    !Array.isArray(raw.quickPicks) ||
    !Array.isArray(raw.operators) ||
    !isNumber(raw.operatorsOnline)
  ) {
    logWarn('HomeFeed:UnreadableModules', new HomeFeedContractError('modules'))
    return null
  }
  return {
    nearbyServices: readEach(raw.nearbyServices, readListing),
    quickPicks: readEach(raw.quickPicks, readListing),
    operators: readEach(raw.operators, readListing),
    operatorsOnline: raw.operatorsOnline,
  }
}

function readLocation(raw: Fields): HomeFeedLocation {
  const source = HOME_FEED_LOCATION_SOURCES.find((one) => one === raw.source)
  if (!source) throw new HomeFeedContractError('location.source')
  return {
    source,
    governorateId: read(raw, 'governorateId', isNullOr(isNumber)),
    governorateName: read(raw, 'governorateName', isNullOr(isString)),
    wilayaId: read(raw, 'wilayaId', isNullOr(isNumber)),
    wilayaName: read(raw, 'wilayaName', isNullOr(isString)),
    ...(raw.outsideServiceArea === true ? { outsideServiceArea: true } : null),
  }
}

/**
 * Reads one page of the home for the tab that was asked for: from the server, or
 * the phone's copy of page one. A wrong contract number or a missing field the
 * home can't do without throws; an unreadable card or module only goes missing.
 */
export function parseHomeFeedPage(raw: unknown, section: HomeFeedSection): HomeFeedPage {
  if (!isFields(raw) || raw.contractVersion !== HOME_FEED_CONTRACT_VERSION) throw new HomeFeedContractError('contractVersion')
  if (raw.section !== section) throw new HomeFeedContractError('section')
  if (!Array.isArray(raw.items)) throw new HomeFeedContractError('items')
  return {
    contractVersion: HOME_FEED_CONTRACT_VERSION,
    section,
    sessionId: read(raw, 'sessionId', isNullOr(isString)),
    generatedAt: read(raw, 'generatedAt', isString),
    personalized: read(raw, 'personalized', isBoolean),
    location: readLocation(read(raw, 'location', isFields)),
    modules: readModules(raw.modules),
    items: readEach(raw.items, readCardItem),
    nextCursor: read(raw, 'nextCursor', isNullOr(isString)),
    hasMore: read(raw, 'hasMore', isBoolean),
  }
}

export function parseHomeFeedNewCount(raw: unknown): HomeFeedNewCount {
  if (!isFields(raw)) throw new HomeFeedContractError('new-count')
  return { count: read(raw, 'count', isNumber), capped: read(raw, 'capped', isBoolean) }
}
