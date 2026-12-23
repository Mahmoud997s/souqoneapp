const TRANSFORMATIONS = {
  /** The large card's photo. */
  large: 'w_800,f_auto,q_auto',
  /** The photo of every smaller card. */
  small: 'w_600,f_auto,q_auto',
  /** A person's photo on a card. */
  avatar: 'w_96,f_auto,q_auto',
} as const

export type CardImageSize = keyof typeof TRANSFORMATIONS

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/
/** A path part such as `w_800,f_auto`: every piece starts with one of Cloudinary's short parameter names. */
const TRANSFORMATION_PART = /^(?:[a-z]{1,2}|dpr)_[^,/]+(?:,(?:[a-z]{1,2}|dpr)_[^,/]+)*\//

/**
 * The same photo at the size a card draws, so a list downloads a card's worth of pixels and not the original.
 * An address outside Cloudinary, or one that already asks for a size, comes back as it is.
 */
export function cardImageUrl(url: string, size: CardImageSize): string {
  const match = CLOUDINARY_UPLOAD.exec(url)
  if (!match) return url
  const [, base, rest] = match
  return TRANSFORMATION_PART.test(rest) ? url : `${base}${TRANSFORMATIONS[size]}/${rest}`
}
