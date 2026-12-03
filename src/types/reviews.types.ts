export interface ReviewItem {
  id: string
  rating?: number
  comment?: string
  createdAt?: string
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
