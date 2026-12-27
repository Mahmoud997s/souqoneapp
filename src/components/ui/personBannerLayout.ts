import { Typography } from '../../constants/typography'

export const PERSON_BANNER = {
  height: 116,
  radius: 20,
  side: 18,
  title: Typography.heading.heavy,
  text: Typography.small.regular,
  action: 32,
  actionTop: 4,
  actionText: Typography.label.heavy,
  actionIcon: 16,
  /** The picture behind the words, as it is drawn. */
  scene: { width: 384, height: 116 },
  /** The person stands on the card's lower edge, taller than the card, in the middle of the picture's rings. */
  person: { height: 128, middle: 77 },
} as const

const { scene, person, height, side } = PERSON_BANNER
/** On a narrower card the picture and the person move this much of what is missing towards the edge, and leave the words more room. */
const EDGE_SHARE = 0.22
/** Between the words and the person. */
const GAP = 6

export interface PersonBannerLayout {
  width: number
  scene: { width: number; height: number; top: number; end: number }
  /** From the card's edge on the person's side to the middle of the person. */
  personMiddle: number
  /** From where the words start to the middle of the person, less the space between them. */
  wordsRoom: number
}

/** Where a banner this wide puts its picture, its person and its words. */
export function personBannerLayout(width: number): PersonBannerLayout {
  const scale = Math.max(1, width / scene.width)
  const outside = Math.max(0, scene.width - width) * EDGE_SHARE
  const personMiddle = person.middle * scale - outside
  return {
    width,
    scene: {
      width: scene.width * scale,
      height: scene.height * scale,
      top: (height - scene.height * scale) / 2,
      end: -outside,
    },
    personMiddle,
    wordsRoom: width - side - personMiddle - GAP,
  }
}
