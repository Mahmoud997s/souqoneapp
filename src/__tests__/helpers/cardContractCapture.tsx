/**
 * Shared helpers for the card wrapper contract specs.
 *
 * The specs replace ListingCardBase with a stub that records its props into `capturedCalls`;
 * `capture` renders a wrapper and returns what that wrapper handed to ListingCardBase.
 */
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { parsePriceAmount } from '../../utils/numberFormat'
import type { UnifiedCardItem } from '../../types/unified-card.types'

export const capturedCalls: Record<string, unknown>[] = []

/** Stub for `ListingCardBase`: records props and renders custom badges so their text is visible. */
export function ListingCardBaseStub(props: Record<string, unknown>) {
  const { View } = require('react-native') as typeof import('react-native')
  capturedCalls.push(props)
  return React.createElement(View, null, (props.customBadges as React.ReactNode) ?? null)
}

type Json = null | string | number | boolean | Json[] | { [key: string]: Json }

function collectText(node: unknown): string[] {
  if (node == null) return []
  if (typeof node === 'string') return [node]
  if (Array.isArray(node)) return node.flatMap(collectText)
  return collectText((node as { children?: unknown }).children)
}

function plain(value: unknown): Json {
  if (value === undefined) return '[undefined]'
  if (value === null) return null
  if (typeof value === 'function') return '[fn]'
  if (React.isValidElement(value)) return '[element]'
  if (Array.isArray(value)) return value.map(plain)
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, plain(v)]),
    )
  }
  return value as Json
}

export async function capture(element: React.ReactElement) {
  capturedCalls.length = 0
  await render(element)
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  const { item: _item, ...rest } = props as { item?: unknown }
  return { props: plain(rest), customBadgeTexts: collectText(screen.toJSON()) }
}

export const noop = () => undefined

export const img = (n: number) => Array.from({ length: n }, (_, i) => `https://img.test/${i}.jpg`)

type Row = Record<string, unknown>

function nonEmpty(value: unknown): unknown[] | undefined {
  return Array.isArray(value) && value.length > 0 ? value : undefined
}

/**
 * Card fixtures and older specs keep pictures and seller flags where the server row has them
 * (in `raw`, or on a row passed with no `raw`). The mappers put them on the flat card item and the
 * cards read only that, so this lifts them by the rule the cards used to apply themselves:
 * the item list, then the row list, then the single `imageUrl` or `image`; the seller flag from the
 * item, then the row, its `user`, its `seller`; the negotiable flag from the item, then the row;
 * the photo total from `imageCount`, then `_count.images`, on the item, then the row; the daily
 * and monthly rental prices from the item, then the row, kept only when above zero, as the
 * vehicle mappers do.
 */
export function withMappedBasics(item: Row): Row & UnifiedCardItem {
  const row = (item.raw && typeof item.raw === 'object' ? item.raw : item) as Row
  const owner = (key: string) => (row[key] as { isVerified?: boolean } | undefined)?.isVerified
  const single = item.imageUrl || row.imageUrl || item.image || row.image
  const rawImages = nonEmpty(item.images) ?? nonEmpty(row.images) ?? (single ? [single] : [])
  const images = rawImages
    .map((x) => {
      if (typeof x === 'string') return x
      if (typeof x === 'object' && x !== null) {
        const img = x as { url?: unknown; path?: unknown }
        if (typeof img.url === 'string') return img.url
        if (typeof img.path === 'string') return img.path
      }
      return null
    })
    .filter((x): x is string => x !== null)
  const lifted: Row = {
    images,
    isVerified: Boolean(item.isVerified ?? row.isVerified ?? owner('user') ?? owner('seller') ?? false),
  }
  const negotiable = item.isPriceNegotiable ?? row.isPriceNegotiable
  if (negotiable !== undefined) lifted.isPriceNegotiable = negotiable
  const total = (value: unknown) => (value as { images?: number } | undefined)?.images
  const imageCount = item.imageCount ?? row.imageCount ?? total(item._count) ?? total(row._count)
  if (imageCount !== undefined) lifted.imageCount = imageCount
  for (const key of ['dailyPrice', 'monthlyPrice']) {
    const amount = parsePriceAmount(item[key] ?? row[key])
    if (amount > 0) lifted[key] = amount
  }
  return {
    id: typeof item.id === 'string' ? item.id : '',
    title: typeof item.title === 'string' ? item.title : '',
    ...item,
    ...lifted,
    images,
  }
}
