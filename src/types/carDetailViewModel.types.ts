import type {
  PriceView,
  GalleryImage,
  SellerView,
  SpecItemView,
  SpecSectionView,
  BaseDetailViewModel,
} from './listingDetail.types'

export type {
  PriceView,
  GalleryImage,
  SellerView,
  SpecItemView,
  SpecSectionView,
  BaseDetailViewModel,
}

export interface CarDetailViewModel extends BaseDetailViewModel {
  keySpecs: SpecItemView[]
  specsSections: SpecSectionView[]
}
