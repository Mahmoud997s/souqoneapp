import contract from './options-contract.json'

export type ImageSection = keyof typeof contract.maxImages

export const MAX_IMAGES_BY_SECTION: Record<ImageSection, number> = contract.maxImages
