/** How the listing card is drawn: the full width of the screen, in a row that swipes, or half the screen beside another. */
export type CardSize = 'large' | 'row' | 'small'

/** The sizes with room for the owner's buttons. */
export type OwnerCardSize = Exclude<CardSize, 'small'>
