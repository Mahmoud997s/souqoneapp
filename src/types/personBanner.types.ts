/** A banner of the app's own, with a person standing on it. */
export interface PersonBannerContent {
  title: string
  text: string
  action: string
  /** Behind the words: a drawing in the brand's colour, with the rings round the person. */
  scene: number
  person: {
    image: number
    /** Width over height. */
    ratio: number
  }
}
