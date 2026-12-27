/** Where all the reviews of a person, or of an operator's work, are read. */
export function reviewsRouteOf(id: string, type: 'USER' | 'OPERATOR_LISTING'): string {
  return `/reviews/${id}?type=${type}`
}
