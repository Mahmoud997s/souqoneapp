import { useEffect, useState } from 'react';
import { locationsApi } from '../api/locations';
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

let cachedTopCities: ResolvedTopCity[] | null = null;
let pendingTopCities: Promise<ResolvedTopCity[]> | null = null;

async function loadTopCitiesOnce(): Promise<ResolvedTopCity[]> {
  if (cachedTopCities !== null) return cachedTopCities;
  if (pendingTopCities) return pendingTopCities;

  pendingTopCities = (async () => {
    try {
      const governorates = await locationsApi.getGovernorates();
      if (!Array.isArray(governorates) || governorates.length === 0) {
        return [];
      }

      const govByNameEn = new Map(
        governorates
          .filter((g) => Boolean(g.nameEn))
          .map((g) => [g.nameEn.trim().toLowerCase(), g]),
      );

      const neededGovIds = Array.from(
        new Set(
          TOP_CITY_SPECS.map(
            (spec) => govByNameEn.get(spec.governorateNameEn.toLowerCase())?.id,
          ).filter((id): id is number => typeof id === 'number'),
        ),
      );

      const results = await Promise.allSettled(
        neededGovIds.map(async (govId) => {
          const list = await locationsApi.getWilayas(govId);
          return (Array.isArray(list) ? list : []).map((w) => ({
            ...w,
            governorateId: govId,
          }));
        }),
      );

      const allWilayas: WilayaWithGovernorate[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled') {
          allWilayas.push(...r.value);
        }
      }

      const resolved = resolveTopCities(allWilayas);
      if (resolved.length > 0) {
        cachedTopCities = resolved;
      }
      return resolved;
    } catch {
      return [];
    } finally {
      pendingTopCities = null;
    }
  })();

  return pendingTopCities;
}

/**
 * Shared session-cached hook returning resolved top city tiles for all 4 vertical visual filters.
 */
export function useTopCities(): ResolvedTopCity[] {
  const [cities, setCities] = useState<ResolvedTopCity[]>(() => cachedTopCities ?? []);

  useEffect(() => {
    if (cachedTopCities !== null) {
      setCities(cachedTopCities);
      return;
    }
    let cancelled = false;
    loadTopCitiesOnce().then((resolved) => {
      if (!cancelled) {
        setCities(resolved);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return cities;
}
