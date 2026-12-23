import type { ComponentProps } from 'react'
import type { Ionicons } from '@expo/vector-icons'
import {
  buildListingShareUrl,
  normalizeListingEntityType,
  type ListingRouteEntityType,
} from '../../../navigation/listingRoutes'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { busCardContent } from './busCardModel'
import { carCardContent } from './carCardModel'
import { pickMark, type CardMarks } from './cardMark'
import { equipmentCardContent } from './equipmentCardModel'
import { partCardContent } from './partCardModel'
import { serviceCardContent } from './serviceCardModel'

type IconName = ComponentProps<typeof Ionicons>['name']

/** One fact under the title. */
export interface CardSpec {
  icon: IconName
  label: string
  /** Said before the listing is opened, so it stands out and is never cut. */
  isWarning?: boolean
}

/** A fact a section may have: with no words it is left out. */
export interface SpecCandidate {
  icon: IconName
  label: string | null | undefined
}

/** What a section decides about its card. */
export interface CardContent {
  title: string
  priceLabel: string
  isNegotiable: boolean
  marks: CardMarks
  /** The section's facts in order, the stand-ins last: the card shows the first three it has. */
  specs: SpecCandidate[]
  /** Drawn on a listing with no photo. */
  placeholderIcon: IconName
  /** How a shared message names the listing: "شاهد هذه السيارة المعروضة على سوق ون". */
  shareName: string
}

/** Everything a listing card draws that depends on the section. */
export interface ListingCardModel {
  entityType: ListingRouteEntityType
  title: string
  priceLabel: string
  isNegotiable: boolean
  mark: string | null
  specs: CardSpec[]
  placeholderIcon: IconName
  shareMessage: string
}

const SPEC_LIMIT = 3

function contentOf(entityType: ListingRouteEntityType, item: UnifiedCardItem): CardContent {
  switch (entityType) {
    case 'BUS_LISTING':
      return busCardContent(item)
    case 'EQUIPMENT_LISTING':
      return equipmentCardContent(item)
    case 'SPARE_PART':
      return partCardContent(item)
    case 'CAR_SERVICE':
      return serviceCardContent(item)
    default:
      return carCardContent(item)
  }
}

/** The first facts the listing has. What the photo's mark already says is not said again. */
function shownSpecs(candidates: readonly SpecCandidate[], mark: string | null): CardSpec[] {
  return candidates
    .flatMap(({ icon, label }) => (label && label !== mark ? [{ icon, label }] : []))
    .slice(0, SPEC_LIMIT)
}

export function getCardModel(item: UnifiedCardItem): ListingCardModel {
  const entityType = normalizeListingEntityType(item.contactEntityType)
  const { title, priceLabel, isNegotiable, marks, specs, placeholderIcon, shareName } = contentOf(entityType, item)
  const mark = pickMark(marks)
  return {
    entityType,
    title,
    priceLabel,
    isNegotiable,
    mark,
    specs: shownSpecs(specs, mark),
    placeholderIcon,
    shareMessage: `شاهد ${shareName} على سوق ون: ${title}\nالسعر: ${priceLabel}\n${buildListingShareUrl(entityType, item.id)}`,
  }
}
