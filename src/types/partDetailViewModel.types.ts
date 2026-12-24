import type { BaseDetailViewModel, SpecItemView } from './listingDetail.types'

export interface PartDetailViewModel extends BaseDetailViewModel {
  partCategoryLabel: string
  originalityLabel: string
  /** The makes and models the part fits, by name. */
  compatibleMakesLabels: string[]
  compatibleModels: string[]
  compatibleVehicleTypesLabels: string[]
  specItems: SpecItemView[]
}
