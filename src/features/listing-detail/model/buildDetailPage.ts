import type { DetailBar, DetailBlock, DetailPageModel } from './detailPage.types'
import { ownerStatusOf } from '../../../utils/listing-status/ownerCardState'
import { closedLabelOf, detailAvailability, detailNotice, type DetailAvailability } from './detailStatus'
import { scheduleOf } from './schedule'
import type { SectionContent } from './sectionContent.types'

interface Reading {
  isOwner: boolean
  availability: DetailAvailability
  now: Date
}

function topBlocks(content: SectionContent, { isOwner, now }: Reading): DetailBlock[] {
  const blocks: DetailBlock[] = []
  const notice = detailNotice(content.status, content.createdAt, isOwner, now)
  if (notice) blocks.push({ kind: 'notice', notice })
  if (isOwner && content.hiddenByModeration) blocks.push({ kind: 'hidden', reason: content.moderationReason })
  if (isOwner) blocks.push({ kind: 'ownerStrip', status: ownerStatusOf(content.status, content.hiddenByModeration) })
  blocks.push({ kind: 'summary', summary: content.summary })
  return blocks
}

function adBlocks(content: SectionContent, { now }: Reading): DetailBlock[] {
  const { facts, description, specsTitle, specs, rental, wanted, contract, features, website, place } = content
  const blocks: DetailBlock[] = []
  if (facts.length > 0) blocks.push({ kind: 'facts', facts })
  if (description.trim()) blocks.push({ kind: 'description', text: description })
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

function peopleBlocks(content: SectionContent, { isOwner, availability }: Reading): DetailBlock[] {
  const blocks: DetailBlock[] = []
  const sellerId = content.seller.id
  if (!isOwner) blocks.push({ kind: 'seller', seller: content.seller, canReveal: availability === 'open' })
  if (sellerId) blocks.push({ kind: 'rating', sellerId, canRate: !isOwner })
  blocks.push({ kind: 'similar', section: content.section, browseRoute: content.browseRoute })
  const advice = isOwner ? content.safety.owner : content.safety.buyer
  blocks.push({ kind: 'safety', ...advice, reportModel: isOwner ? null : content.reportModel })
  return blocks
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
    whatsappEnabled: content.whatsappEnabled,
    requestLabel: content.requestLabel,
    closedLabel: closedLabelOf(content.status),
    blocks: [...topBlocks(content, reading), ...adBlocks(content, reading), ...peopleBlocks(content, reading)],
    bar: barOf(availability, isOwner),
    isOwner,
    isHidden: content.hiddenByModeration,
  }
}
