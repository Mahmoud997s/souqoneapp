import type { WilayaRef } from '../types/location.types';

export interface TopCitySpec {
  readonly nameEn: string;
  readonly governorateNameEn: string;
}

export interface ResolvedTopCity {
  readonly id: string;
  readonly extraId: number;
  readonly name: string;
  readonly nameEn: string;
}

export interface WilayaWithGovernorate extends WilayaRef {
  governorateId: number;
}

/**
 * Canonical 8 top Omani cities using exact `nameEn` spellings returned by
 * GET /api/v1/locations/wilayas and GET /api/v1/locations/governorates.
 */
export const TOP_CITY_SPECS: readonly TopCitySpec[] = [
  { nameEn: 'Muscat', governorateNameEn: 'Muscat' },
  { nameEn: 'Sohar', governorateNameEn: 'Al Batinah North' },
  { nameEn: 'Sur', governorateNameEn: 'Ash Sharqiyah South' },
  { nameEn: 'Nizwa', governorateNameEn: 'Ad Dakhiliyah' },
  { nameEn: 'Salalah', governorateNameEn: 'Dhofar' },
  { nameEn: 'Ibri', governorateNameEn: 'Ad Dhahirah' },
  { nameEn: 'Al Buraimi', governorateNameEn: 'Al Buraimi' },
  { nameEn: 'Rustaq', governorateNameEn: 'Al Batinah South' },
] as const;

/**
 * Resolves TOP_CITY_SPECS against a list of wilayas by exact `nameEn` (case-insensitive).
 * Any city not found in the provided list is hidden.
 */
export function resolveTopCities(
  wilayas: ReadonlyArray<WilayaWithGovernorate>,
): ResolvedTopCity[] {
  if (!wilayas || wilayas.length === 0) return [];
  const byNameEn = new Map<string, WilayaWithGovernorate>();
  for (const w of wilayas) {
    if (w.nameEn) {
      byNameEn.set(w.nameEn.trim().toLowerCase(), w);
    }
  }

  const resolved: ResolvedTopCity[] = [];
  for (const spec of TOP_CITY_SPECS) {
    const match = byNameEn.get(spec.nameEn.toLowerCase());
    if (!match) continue;
    resolved.push({
      id: String(match.id),
      extraId: match.governorateId,
      name: match.nameAr || match.nameEn,
      nameEn: match.nameEn,
    });
  }
  return resolved;
}
