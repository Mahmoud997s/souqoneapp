import { User } from './auth.types'

export interface PublicProfileCounts {
  listings: number
  busListings: number
  equipmentListings: number
  operatorListings: number
  spareParts: number
  carServices: number
  driverJobs: number
}

export interface PublicProfile extends User {
  _count: PublicProfileCounts
  totalListings: number
  averageRating?: number | null
  reviewCount?: number
}

export interface MenuItem {
  icon: string
  title: string
  subTitle?: string
  route?: string
  onPress?: () => void
  iconColor?: string
  badge?: string | number
  isSkeleton?: boolean
}

export interface ProfileContactVisibilityFields {
  showPhoneOnProfile?: boolean
  showWhatsappOnProfile?: boolean
}

export type UserWithContactVisibility = User & ProfileContactVisibilityFields
