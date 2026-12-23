import type { NativeIntent } from 'expo-router'
import { HOME_CATEGORIES } from '../src/constants/homeCategories'

const BROWSE_BY_SECTION = new Map<string, string>(
  HOME_CATEGORIES.filter(({ id, route }) => route === `/${id}/browse`).map(({ id, route }) => [id, route])
)

/** A section with nothing after it: https://souqoneom.com/cars, souqone://cars or /cars, then its query. */
const SECTION_LINK = /^(?:https?:\/\/[^/?#]+\/|souqone:\/\/\/?|\/)([a-z]+)\/?([?#].*)?$/

/** The website keeps a front page for each section, and the app opens its links on the section's browse page. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ path }) => {
  const [, section, query = ''] = SECTION_LINK.exec(path) ?? []
  const browse = BROWSE_BY_SECTION.get(section)
  return browse ? browse + query : path
}
