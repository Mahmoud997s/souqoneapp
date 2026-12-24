import type { BaseDetailViewModel, SpecItemView, SpecSectionView } from './listingDetail.types'

export interface CarDetailViewModel extends BaseDetailViewModel {
  keySpecs: SpecItemView[]
  specsSections: SpecSectionView[]
}
