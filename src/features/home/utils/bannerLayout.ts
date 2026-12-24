import { HOME } from '../homeTokens'

const { scene, person, height, side } = HOME.banner
/** On a narrower card the picture and the person move this much of what is missing towards the edge, and leave the words more room. */
const EDGE_SHARE = 0.22
/** Between the words and the person. */
const GAP = 6

export interface BannerLayout {
  width: number
  scene: { width: number; height: number; top: number; end: number }
  /** From the card's edge on the person's side to the middle of the person. */
  personMiddle: number
  /** From where the words start to the middle of the person, less the space between them. */
  wordsRoom: number
}

/** Where a banner this wide puts its picture, its person and its words. */
export function bannerLayout(width: number): BannerLayout {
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
