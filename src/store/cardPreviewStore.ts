/** What a pressed card showed, so its page can show it before the ad is read. */
export interface CardPreview {
  id: string
  title: string
  priceLabel: string
  imageUrl?: string
}

let last: CardPreview | null = null

export function rememberCardPreview(preview: CardPreview): void {
  last = preview
}

export function cardPreviewOf(id: string): CardPreview | null {
  return last?.id === id ? last : null
}
