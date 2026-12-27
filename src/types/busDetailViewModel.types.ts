import type { BaseDetailViewModel, SpecItemView } from './listingDetail.types'
import type { DealType } from '../constants/options/dealType'

export type BusContractView =
  | { access: 'hidden' }                 // مفيش عقد أو العقد منتهي
  | { access: 'locked' }                 // زائر: بطاقة مقفولة تدعو لتسجيل الدخول
  | {
      access: 'visible'
      clientName?: string
      monthlyIncome: number               // contractMonthly كرقم
      durationMonths?: number             // contractDuration
      expiryIso?: string                  // contractExpiry
    }

export interface BusDetailViewModel extends BaseDetailViewModel {
  dealType: DealType
  hasContract: boolean
  year?: number
  capacity?: number
  mileageLabel?: string
  specItems: SpecItemView[]
  featureLabels: string[]
  contract: BusContractView
}
