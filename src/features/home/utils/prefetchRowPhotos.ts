import { Image } from 'expo-image'
import type { HomeRow } from './buildHomeRows'
import type { HomeFeedEntityType, HomeFeedCard } from '../api/homeFeedTypes'
import { homeCardPhoto } from './homeCardMapping'

/** Rows whose photos were already asked for; a row the list keeps is never asked again. */
const asked = new WeakSet<HomeRow>()

type CardRef = { entityType: HomeFeedEntityType; card: HomeFeedCard }

function cardsOf(row: HomeRow): readonly CardRef[] {
  switch (row.type) {
    case 'own':
    case 'large':
    case 'operator':
      return [row.item]
    case 'operators':
    case 'pair':
      return row.items
    case 'strip':
      return row.strip.items
    default:
      return []
  }
}

/**
 * Starts loading the first photo of every card in rows the list has not seen yet,
 * as soon as their page arrives, so a card that scrolls in during a fling finds its
 * photo already in the image cache instead of drawing blank while it downloads.
 * The download and decode run in native code; on the JS thread this is one pass
 * over the new rows per page. Uses the same cache policy as the cards ('memory-disk').
 */
export function prefetchRowPhotos(rows: readonly HomeRow[]): void {
  const urls: string[] = []
  for (const row of rows) {
    if (asked.has(row)) continue
    asked.add(row)
    for (const { entityType, card } of cardsOf(row)) {
      const url = homeCardPhoto(entityType, card)
      if (url) urls.push(url)
    }
  }
  if (urls.length > 0) void Image.prefetch(urls, { cachePolicy: 'memory-disk' }).catch(() => undefined)
}
