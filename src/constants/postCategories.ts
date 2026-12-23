import { HOME_CATEGORIES } from './homeCategories'

/** The sections a listing can be added to, in the order the sheet shows them. An operator is added from the equipment. */
const POST_CATEGORY_IDS = ['cars', 'buses', 'equipment', 'services', 'parts'] as const

export type PostCategoryId = (typeof POST_CATEGORY_IDS)[number]

export interface PostCategoryOption {
  id: PostCategoryId
  label: string
  image: number
}

/** Each with its name and picture from the home. */
export const POST_CATEGORIES: readonly PostCategoryOption[] = POST_CATEGORY_IDS.flatMap((id) =>
  HOME_CATEGORIES.filter((section) => section.id === id).map(({ label, image }) => ({ id, label, image })),
)
