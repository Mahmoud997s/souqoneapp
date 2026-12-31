import { PRICE_ON_REQUEST, formatPriceAmount } from '../../../../utils/numberFormat'
import { rangePrice } from '../../../../utils/listing-detail/formatters'
import type {
  ServicePriceViewModel,
  ServiceWebsiteViewModel,
} from '../../../../types/serviceDetailViewModel.types'
import { formatSingleTimeDisplay } from '../../../../utils/workingTime'

/**
 * Formats open and close hours into human readable Arabic schedule label.
 */
export function formatServiceWorkingHours(
  open?: string | null,
  close?: string | null
): string | undefined {
  const formattedOpen = formatSingleTimeDisplay(open)
  const formattedClose = formatSingleTimeDisplay(close)

  if (formattedOpen && formattedClose) {
    return `من ${formattedOpen} إلى ${formattedClose}`
  }
  if (formattedOpen) {
    return `يبدأ العمل ${formattedOpen}`
  }
  if (formattedClose) {
    return `حتى ${formattedClose}`
  }
  return undefined
}

/** A price written as the page shows it: a range, a starting price, a fixed one, a ceiling, or none. */
export function formatServicePrice(priceFrom?: unknown, priceTo?: unknown, currency?: string): ServicePriceViewModel {
  const parseNum = (v: unknown): number | null => {
    if (v === null || v === undefined) return null
    const n = typeof v === 'number' ? v : parseFloat(String(v))
    return !Number.isFinite(n) || n <= 0 ? null : n
  }

  const from = parseNum(priceFrom)
  const to = parseNum(priceTo)

  if (from !== null && to !== null && to > from) return { ...rangePrice(from, to, currency), caption: 'نطاق السعر' }
  if (from !== null) {
    const amount = formatPriceAmount(from, currency)
    return from === to ? { text: amount, caption: 'سعر ثابت' } : { text: `من ${amount}`, caption: 'السعر يبدأ من' }
  }
  if (to !== null) return { text: `حتى ${formatPriceAmount(to, currency)}`, caption: 'سعر الخدمة' }
  return { text: PRICE_ON_REQUEST, caption: 'سعر الخدمة' }
}

/**
 * Sanitizes website URL ensuring safe http/https protocol and clean display URL.
 * Rejects javascript:, data:, file:, etc.
 */
export function sanitizeWebsiteUrl(rawUrl?: unknown): ServiceWebsiteViewModel | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined

  const trimmed = rawUrl.trim()
  if (!trimmed) return undefined

  // Reject unsafe schemes
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return undefined
  }

  let finalUrl = trimmed
  if (!/^https?:\/\//i.test(trimmed)) {
    // Prefix https:// if domain-like
    if (trimmed.includes('.') && !trimmed.includes(' ')) {
      finalUrl = `https://${trimmed}`
    } else {
      return undefined
    }
  }

  try {
    const parsed = new URL(finalUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined
    }

    // Reject URLs with embedded credentials (user/password) to prevent phishing/spoofing
    if (parsed.username || parsed.password) {
      return undefined
    }

    // Display URL derived from parsed host + pathname + search (without trailing slash)
    const pathAndQuery = `${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`
    const displayUrl = `${parsed.host}${pathAndQuery}`.replace(/\/+$/, '')
    return {
      url: finalUrl,
      displayUrl,
    }
  } catch {
    return undefined
  }
}
