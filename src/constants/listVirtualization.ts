/**
 * Tuned FlatList virtualization parameters for listing card lists.
 *
 * Viewport & row math (iPhone 13 Pro / 14 Pro Max / 17 Pro, 844-956pt height):
 * - The large ListingCard's row pitch is ~423pt (224pt photo + 183pt body + 2pt border + 14pt gap);
 *   a full-width ListingCardBase row is ~307pt and an OperatorCard row ~162pt (148pt card + 14pt gap).
 * - Visible scroll viewport between header and bottom bar is ~650-760pt (2 large cards, up to 5 operator cards).
 * - A card is one photo and plain views: no blur, no glass, no gradient and no photo slider.
 * - React Native's default windowSize=21 and initialNumToRender=10 keep ~50 cards mounted.
 * - windowSize=5 (2 viewports above + 1 visible + 2 below = ~10-12 cards) cuts mounted cards by ~75%
 *   while maintaining a 2-screen buffer above and below to prevent blank areas on normal scroll.
 * - removeClippedSubviews is intentionally NOT enabled because on iOS it clips outer card drop shadows
 *   and can cause 1-frame transparent flashes when re-attaching native UIVisualEffectView / GlassView subviews.
 */
export const BROWSE_LIST_VIRTUALIZATION_PROPS = {
  initialNumToRender: 5,
  maxToRenderPerBatch: 4,
  windowSize: 5,
  updateCellsBatchingPeriod: 50,
} as const
