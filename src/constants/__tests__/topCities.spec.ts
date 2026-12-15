import {
  TOP_CITY_SPECS,
  resolveTopCities,
  type WilayaWithGovernorate,
} from '../topCities';
import { buildBusesQueryParams } from '../../utils/browse-filters/busesBrowseFilters';

describe('topCities (F12)', () => {
  const sampleWilayas: WilayaWithGovernorate[] = [
    { id: 1, governorateId: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
    { id: 7, governorateId: 2, nameAr: 'صلالة', nameEn: 'Salalah' },
    { id: 21, governorateId: 4, nameAr: 'البريمي', nameEn: 'Al Buraimi' },
    { id: 24, governorateId: 5, nameAr: 'نزوى', nameEn: 'Nizwa' },
    { id: 33, governorateId: 6, nameAr: 'صحار', nameEn: 'Sohar' },
    { id: 39, governorateId: 7, nameAr: 'الرستاق', nameEn: 'Rustaq' },
    { id: 45, governorateId: 8, nameAr: 'صور', nameEn: 'Sur' },
    { id: 57, governorateId: 10, nameAr: 'عبري', nameEn: 'Ibri' },
  ];

  it('resolves all 8 cities by exact API nameEn in declared order with numeric ids from API', () => {
    const resolved = resolveTopCities(sampleWilayas);
    expect(resolved).toHaveLength(TOP_CITY_SPECS.length);
    expect(resolved.map((c) => c.nameEn)).toEqual([
      'Muscat',
      'Sohar',
      'Sur',
      'Nizwa',
      'Salalah',
      'Ibri',
      'Al Buraimi',
      'Rustaq',
    ]);
    expect(resolved[0]).toEqual({ id: '1', extraId: 1, name: 'مسقط', nameEn: 'Muscat' });
    expect(resolved[7]).toEqual({ id: '39', extraId: 7, name: 'الرستاق', nameEn: 'Rustaq' });
  });

  it('hides any city not found in the loaded locations list', () => {
    const subset = sampleWilayas.filter((w) => w.nameEn === 'Muscat' || w.nameEn === 'Sohar');
    const resolved = resolveTopCities(subset);
    expect(resolved.map((c) => c.nameEn)).toEqual(['Muscat', 'Sohar']);
  });

  it('sends sort=popular for buses popular sort (D8 = a)', () => {
    expect(buildBusesQueryParams({ sort: 'popular' })).toEqual({ sort: 'popular' });
  });
});
