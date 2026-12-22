import type { BusesQueryContract } from '../../types/contracts/busesQuery'
import type { CarsQuery } from '../../types/contracts/carsQuery'
import type { EquipmentQueryContract } from '../../types/contracts/equipmentQuery'
import type { PartsQueryContract } from '../../types/contracts/partsQuery'
import type { ServicesQuery } from '../../types/contracts/servicesQuery'

export type PublicProfileQuery =
  | CarsQuery
  | BusesQueryContract
  | EquipmentQueryContract
  | PartsQueryContract
  | ServicesQuery

export type PublicProfileListingVertical = 'car' | 'bus' | 'equipment' | 'part' | 'service'

export const publicProfileKeys = {
  all: ['public-profile-listings'] as const,
  list: (userId: string, vertical: PublicProfileListingVertical, filters: PublicProfileQuery) =>
    ['public-profile-listings', userId, vertical, filters] as const,
}
