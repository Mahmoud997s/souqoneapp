import { useEffect, useMemo, useState } from 'react';
import { locationsApi } from '../api/locations';
import {
  TOP_CITY_SPECS,
  resolveTopCities,
  type ResolvedTopCity,
  type WilayaWithGovernorate,
} from '../constants/topCities';
import { logWarn } from '../utils/safeLog';

/**
 * Resolves the 8 top Omani cities using the session-cached `locationsApi`
 * (`getGovernorates` and `getWilayas`). Keeps no module-level cache of its own.
 */
export function useTopCities(): ResolvedTopCity[] {
  const [wilayas, setWilayas] = useState<WilayaWithGovernorate[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const governorates = await locationsApi.getGovernorates();
      if (!Array.isArray(governorates) || governorates.length === 0) {
        return;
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

      const perGovLists = await Promise.all(
        neededGovIds.map(async (govId) => {
          const list = await locationsApi.getWilayas(govId);
          return (Array.isArray(list) ? list : []).map((w) => ({
            ...w,
            governorateId: govId,
          }));
        }),
      );

      if (!cancelled) {
        setWilayas(perGovLists.flat());
      }
    }

    load().catch((err) => {
      logWarn('useTopCities', err);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return useMemo(() => resolveTopCities(wilayas), [wilayas]);
}
