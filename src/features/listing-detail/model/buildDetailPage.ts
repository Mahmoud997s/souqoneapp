import type { DetailBar, DetailBlock, DetailPageModel } from './detailPage.types'
import { ownerStatusOf } from '../../../utils/listing-status/ownerCardState'
import { closedLabelOf, detailAvailability, detailNotice, isMetRequest, type DetailAvailability } from './detailStatus'
import { scheduleOf } from './schedule'
import { reviewsRouteOf } from './reviewsRoute'
import type { AdContent, OperatorDetails, OperatorPageContent, SectionContent } from './sectionContent.types'

interface Reading {
  isOwner: boolean
  availability: DetailAvailability
  now: Date
}

/** What is said about where the ad stands, before anything about it. */
function noticeBlocks(content: SectionContent, { isOwner, now }: Reading): DetailBlock[] {
  const blocks: DetailBlock[] = []
  const notice = detailNotice({ ...content, isRequest: isRequest(content) }, isOwner, now)
  if (notice) blocks.push({ kind: 'notice', notice })
  if (isOwner && content.hiddenByModeration) {
    blocks.push({ kind: 'hidden', ownNoun: content.subject.ownNoun, reason: content.moderationReason })
  }
  return blocks
}

/** Someone asking to buy or rent, not offering. */
function isRequest({ requestLabel }: SectionContent): boolean {
  return requestLabel !== null
}

function ownerStrip(content: SectionContent): DetailBlock {
  const status = ownerStatusOf(content.status, content.hiddenByModeration)
  // A request that is met reads «مغلق», where an offer reads «مباع».
  const isMet = !content.hiddenByModeration && isMetRequest(content.status, isRequest(content))
  return { kind: 'ownerStrip', noun: content.subject.ownNoun, status: isMet ? { ...status, label: 'مغلق' } : status }
}

function topBlocks(content: SectionContent, reading: Reading): DetailBlock[] {
  const blocks = noticeBlocks(content, reading)
  if (reading.isOwner) blocks.push(ownerStrip(content))
  blocks.push({ kind: 'summary', summary: content.summary })
  return blocks
}

function adBlocks(content: AdContent, { now }: Reading): DetailBlock[] {
  const { facts, description, specsTitle, specs, rental, wanted, contract, features, website, place } = content
  const blocks: DetailBlock[] = []
  if (facts.length > 0) blocks.push({ kind: 'facts', facts })
  if (description.trim()) blocks.push({ kind: 'description', title: 'الوصف', text: description })
  if (specs.length > 0) blocks.push({ kind: 'specs', title: specsTitle, items: specs })
  if (rental) blocks.push({ kind: 'rental', rental })
  if (wanted.length > 0) blocks.push({ kind: 'wanted', rows: wanted })
  if (contract) blocks.push({ kind: 'contract', contract })
  if (features.items.length > 0) blocks.push({ kind: 'features', features })
  const schedule = content.schedule ? scheduleOf(content.schedule, now) : null
  if (schedule) blocks.push({ kind: 'schedule', schedule })
  if (website) blocks.push({ kind: 'website', website })
  if (place) blocks.push({ kind: 'location', place })
  return blocks
}

function closingBlocks(content: SectionContent, { isOwner }: Reading): DetailBlock[] {
  const advice = isOwner ? content.safety.owner : content.safety.buyer
  return [
    { kind: 'similar', section: content.section, browseRoute: content.browseRoute },
    { kind: 'safety', noun: content.subject.noun, ...advice, reportModel: isOwner ? null : content.reportModel },
  ]
}

function peopleBlocks(content: SectionContent, reading: Reading): DetailBlock[] {
  const { isOwner, availability } = reading
  const blocks: DetailBlock[] = []
  const sellerId = content.seller.id
  if (!isOwner) blocks.push({ kind: 'seller', seller: content.seller, canReveal: availability === 'open' })
  if (sellerId) {
    const reviewsRoute = reviewsRouteOf(sellerId, 'USER')
    blocks.push({ kind: 'rating', userId: sellerId, canRate: !isOwner, who: 'البائع', reviewsRoute })
  }
  return [...blocks, ...closingBlocks(content, reading)]
}

/** The operator's own cards, under who they are. A visitor is asked for a rating under the written ones. */
function operatorCards(content: OperatorPageContent, { isOwner }: Reading): DetailBlock[] {
  const { id, description, place, seller, operator } = content
  const { isAvailable, skills, certificates, rates, rating } = operator
  const blocks: DetailBlock[] = [{ kind: 'availability', isAvailable }]
  if (description.trim() || skills.length > 0) blocks.push({ kind: 'description', title: 'نبذة', text: description, rows: skills })
  if (certificates.length > 0) blocks.push({ kind: 'certificates', certificates })
  if (rates.rates.length > 0) blocks.push({ kind: 'rates', rates })
  blocks.push({ kind: 'reviews', operatorId: id, rating })
  if (!isOwner && seller.id) {
    const reviewsRoute = reviewsRouteOf(id, 'OPERATOR_LISTING')
    blocks.push({ kind: 'rating', userId: seller.id, canRate: true, who: 'المشغّل', reviewsRoute })
  }
  if (place) blocks.push({ kind: 'location', place })
  return blocks
}

/** An operator's page is about a person: after any warning comes who they are, and reviews of their work before the map. */
function operatorBlocks(content: OperatorPageContent, reading: Reading): DetailBlock[] {
  const { operator } = content
  const notices = noticeBlocks(content, reading)
  const blocks: DetailBlock[] = [...notices, { kind: 'profile', profile: operator.profile, isUnderNotice: notices.length > 0 }]
  if (reading.isOwner) {
    if (operator.deletionRequestedLabel !== null) {
      blocks.push({ kind: 'pendingDeletion', requestedAtLabel: operator.deletionRequestedLabel })
    }
    blocks.push(ownerStrip(content))
  }
  return [...blocks, ...operatorCards(content, reading), ...closingBlocks(content, reading)]
}

function blocksOf(content: SectionContent, reading: Reading): DetailBlock[] {
  if (content.operator) return operatorBlocks(content, reading)
  return [...topBlocks(content, reading), ...adBlocks(content, reading), ...peopleBlocks(content, reading)]
}

function barOf(availability: DetailAvailability, isOwner: boolean): DetailBar {
  if (isOwner) return 'owner'
  return availability === 'open' ? 'contact' : 'closed'
}

/**
 * The page of an ad of any section: which cards it has, in what order, and what stands at its foot.
 * Null when the reader may not see the ad at all.
 */
export function buildDetailPage(content: SectionContent, viewerId: string | undefined, now: Date): DetailPageModel | null {
  const isOwner = viewerId !== undefined && viewerId === content.seller.id
  const availability = detailAvailability(content.status, content.hiddenByModeration)
  if (availability === 'unavailable' && !isOwner) return null
  const reading = { isOwner, availability, now }
  return {
    id: content.id,
    section: content.section,
    entityType: content.entityType,
    route: content.route,
    browseRoute: content.browseRoute,
    title: content.summary.title,
    priceLabel: content.summary.price.text,
    images: content.images,
    category: content.category,
    cover: content.subject.cover,
    whatsappEnabled: content.whatsappEnabled,
    requestLabel: content.requestLabel,
    closedLabel: closedLabelOf(content.status, isRequest(content)),
    blocks: blocksOf(content, reading),
    bar: barOf(availability, isOwner),
    isOwner,
    isHidden: content.hiddenByModeration,
  }
}
