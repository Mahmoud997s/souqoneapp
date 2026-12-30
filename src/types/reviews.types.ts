export interface ReviewItem {
  id: string
  rating?: number
  comment?: string
  createdAt?: string
  revieweeId?: string
  /** The reviewed account's one answer to it. */
  reply?: { body: string } | null
  reviewer?: {
    id?: string
    displayName?: string
    username?: string
  }
  user?: {
    id?: string
    displayName?: string
    username?: string
  }
}

/** What the server says of all the reviews behind a list, not only the ones read so far. */
export interface ReviewsSummary {
  averageRating: number
  reviewCount: number
}
