import {
  buildEquipmentQueryParams,
  clearEquipmentFilter,
  parseEquipmentInitialFilters,
  mergeEquipmentRouteParams,
  applyEquipmentFilter,
  getEquipmentHoursLabel,
  getEquipmentYearRange,
  buildEquipmentYearRanges,
  EQUIPMENT_YEAR_RANGES,
  EquipmentFilterState,
} from '../equipmentBrowseFilters';
import { EQUIPMENT_QUERY_ALLOW_LIST } from '../../../types/contracts/equipmentQuery';
import { EQUIPMENT_MAKES } from '../../../constants/equipmentMakes';

describe('Equipment Browse Pure Filters & Contract (D-185)', () => {
  describe('buildEquipmentQueryParams', () => {
    it('returns default limit when filters and search are empty', () => {
      const params = buildEquipmentQueryParams({});
      expect(params).toEqual({ limit: 30 });
    });

    it('trims search query', () => {
      const params = buildEquipmentQueryParams({}, '   حفار كوماتسو   ');
      expect(params.search).toBe('حفار كوماتسو');
    });

    it('maps numeric location IDs as numbers to match backend DTO', () => {
      const filters: EquipmentFilterState = {
        governorateId: 1,
        wilayaId: 103,
      };
      const params = buildEquipmentQueryParams(filters);
      expect(params.governorateId).toBe(1);
      expect(params.wilayaId).toBe(103);
    });

    it('converts price and year bounds to numbers', () => {
      const filters: EquipmentFilterState = {
        priceMin: '5000',
        priceMax: '25000',
        yearMin: '2015',
        yearMax: '2022',
      };
      const params = buildEquipmentQueryParams(filters);
      expect(params.minPrice).toBe(5000);
      expect(params.maxPrice).toBe(25000);
      expect(params.yearMin).toBe(2015);
      expect(params.yearMax).toBe(2022);
    });

    it('maps the hours range to hoursUsedMin and hoursUsedMax and never emits the UI keys', () => {
      const filters: EquipmentFilterState = {
        hoursMin: '500',
        hoursMax: '3000',
        hoursId: 'h-1',
      };
      const params = buildEquipmentQueryParams(filters);
      expect(params.hoursUsedMin).toBe(500);
      expect(params.hoursUsedMax).toBe(3000);
      expect('hoursMin' in params).toBe(false);
      expect('hoursMax' in params).toBe(false);
      expect('hoursId' in params).toBe(false);
    });

    it('maps USED condition to conditions=USED,LIKE_NEW,GOOD,FAIR,POOR (D5) and keeps NEW as condition', () => {
      const usedParams = buildEquipmentQueryParams({ condition: 'USED' });
      expect(usedParams.conditions).toBe('USED,LIKE_NEW,GOOD,FAIR,POOR');
      expect(usedParams.condition).toBeUndefined();

      const newParams = buildEquipmentQueryParams({ condition: 'NEW' });
      expect(newParams.condition).toBe('NEW');
      expect(newParams.conditions).toBeUndefined();
    });

    it('EQUIPMENT_MAKES uses canonical keys like Caterpillar (not cat)', () => {
      expect(EQUIPMENT_MAKES.map((m) => m.id)).toContain('Caterpillar');
      expect(EQUIPMENT_MAKES.map((m) => m.id)).not.toContain('cat');
    });
  });

  describe('clearEquipmentFilter', () => {
    it('clears location keys on governorate clear', () => {
      const state: EquipmentFilterState = {
        governorateId: 1,
        wilayaId: 101,
        governorate: 'مسقط',
        city: 'مسقط',
        equipmentType: 'EXCAVATOR',
      };
      const cleared = clearEquipmentFilter(state, 'governorate');
      expect(cleared.governorateId).toBeUndefined();
      expect(cleared.wilayaId).toBeUndefined();
      expect(cleared.governorate).toBeUndefined();
      expect(cleared.city).toBeUndefined();
      expect(cleared.equipmentType).toBe('EXCAVATOR');
    });

    it('clears hours bounds and hoursId on hours clear', () => {
      const state: EquipmentFilterState = {
        hoursMin: '100',
        hoursMax: '2000',
        hoursId: 'range-1',
      };
      const cleared = clearEquipmentFilter(state, 'hours');
      expect(cleared.hoursMin).toBeUndefined();
      expect(cleared.hoursMax).toBeUndefined();
      expect(cleared.hoursId).toBeUndefined();
    });

    it('clears category and categoryId on category clear', () => {
      const state: EquipmentFilterState = {
        equipmentType: 'BULLDOZER',
        categoryId: 'BULLDOZER',
      };
      const cleared = clearEquipmentFilter(state, 'category');
      expect(cleared.equipmentType).toBeUndefined();
      expect(cleared.categoryId).toBeUndefined();
    });
  });

  describe('Contract Verification', () => {
    it('emits ONLY keys defined in EQUIPMENT_QUERY_ALLOW_LIST', () => {
      const filters: EquipmentFilterState = {
        equipmentType: 'CRANE',
        categoryId: 'CRANE',
        dealType: 'SALE',
        governorateId: 1,
        wilayaId: 101,
        governorate: 'مسقط',
        city: 'السيب',
        condition: 'USED',
        conditionId: 'USED',
        priceMin: '10000',
        priceMax: '50000',
        priceId: 'p-1',
        yearMin: '2016',
        yearMax: '2021',
        yearId: 'y-1',
        hoursMin: '500',
        hoursMax: '4000',
        hoursId: 'h-1',
        make: 'Caterpillar',
        model: 'CAT 320',
        sortBy: 'price_asc',
      };

      const params = buildEquipmentQueryParams(filters, 'crane');
      const allowSet = new Set<string>(EQUIPMENT_QUERY_ALLOW_LIST);

      Object.keys(params).forEach((key) => {
        expect(allowSet.has(key)).toBe(true);
      });

      expect('hoursMin' in params).toBe(false);
      expect('priceId' in params).toBe(false);
      expect('city' in params).toBe(false);
    });
  });

  describe('Route Param Parsing and Merging', () => {
    it('parses initial filters from URL params', () => {
      const initial = parseEquipmentInitialFilters({
        dealType: 'RENTAL',
        equipmentType: 'FORKLIFT',
      });
      expect(initial.dealType).toBe('RENTAL');
      expect(initial.equipmentType).toBe('FORKLIFT');
    });

    it('safely handles repeated parameters (string[]) from Expo Router', () => {
      const initial = parseEquipmentInitialFilters({
        dealType: ['', '  ', 'RENTAL', 'SALE'],
        equipmentType: ['FORKLIFT', 'CRANE'],
        governorateId: ['4', '5'],
      });
      expect(initial.dealType).toBe('RENTAL');
      expect(initial.equipmentType).toBe('FORKLIFT');
      expect(initial.governorateId).toBe(4);

      const emptyFirstGov = parseEquipmentInitialFilters({
        governorateId: ['', '4'],
      });
      expect(emptyFirstGov.governorateId).toBeUndefined();

      const merged = mergeEquipmentRouteParams({}, {
        type: ['', 'used', 'new'],
        equipmentType: ['LOADER', 'DOZER'],
        wilayaId: ['108', '109'],
      });
      expect(merged.condition).toBe('USED');
      expect(merged.equipmentType).toBe('LOADER');
      expect(merged.wilayaId).toBe(108);
    });

    it('merges route params into existing filter state without wiping selections (G-07)', () => {
      const existing: EquipmentFilterState = {
        equipmentType: 'GENERATOR',
        priceMin: '500',
        priceMax: '2000',
      };
      const merged = mergeEquipmentRouteParams(existing, { dealType: 'SALE' });
      expect(merged.equipmentType).toBe('GENERATOR');
      expect(merged.priceMin).toBe('500');
      expect(merged.priceMax).toBe('2000');
      expect(merged.dealType).toBe('SALE');
    });

    it('clears retained wilayaId when route updates governorateId without an explicit wilayaId', () => {
      const existing: EquipmentFilterState = {
        governorateId: 1,
        wilayaId: 101,
      };

      const changed = mergeEquipmentRouteParams(existing, { governorateId: '2' });
      expect(changed.governorateId).toBe(2);
      expect(changed.wilayaId).toBeUndefined();

      const same = mergeEquipmentRouteParams(existing, { governorateId: '1' });
      expect(same.governorateId).toBe(1);
      expect(same.wilayaId).toBe(101);

      const withWilaya = mergeEquipmentRouteParams(existing, { governorateId: '2', wilayaId: '201' });
      expect(withWilaya.governorateId).toBe(2);
      expect(withWilaya.wilayaId).toBe(201);
    });
  });

  describe('getEquipmentHoursLabel', () => {
    it.each([
      ['no hours filter', {}, undefined],
      ['quick chip range', { hoursMin: '1000', hoursMax: '3000' }, '1,000 - 3,000 ساعة'],
      ['sheet limit with the same maximum', { hoursMax: '3000' }, 'أقل من 3,000 ساعة'],
      ['open-ended quick chip range', { hoursMin: '5000', hoursMax: '999999' }, 'أكثر من 5,000 ساعة'],
      ['sheet limit no chip range has', { hoursMax: '10000' }, 'أقل من 10,000 ساعة'],
    ])('names the %s', (_scenario, hours, label) => {
      expect(getEquipmentHoursLabel(hours)).toBe(label);
    });
  });

  describe('applyEquipmentFilter', () => {
    it('applies category selection', () => {
      const res = applyEquipmentFilter({}, 'category', 'EXCAVATOR');
      expect(res.equipmentType).toBe('EXCAVATOR');
      expect(res.categoryId).toBe('EXCAVATOR');
    });

    it('applies condition selection', () => {
      const res = applyEquipmentFilter({}, 'condition', 'USED');
      expect(res.condition).toBe('USED');
      expect(res.conditionId).toBe('USED');
    });

    it('applies price range and clears on all', () => {
      const res = applyEquipmentFilter({}, 'price', 'p1');
      expect(res.priceId).toBe('p1');
      expect(res.priceMin).toBe('0');
      expect(res.priceMax).toBe('50');

      const cleared = applyEquipmentFilter(res, 'price', 'all');
      expect(cleared.priceId).toBeUndefined();
      expect(cleared.priceMin).toBeUndefined();
      expect(cleared.priceMax).toBeUndefined();
    });

    it('applies year range and clears on all', () => {
      const res = applyEquipmentFilter({}, 'year', 'y2');
      expect(res.yearId).toBe('y2');
      expect(getEquipmentYearRange(res)?.id).toBe('y2');

      const cleared = applyEquipmentFilter(res, 'year', 'all');
      expect(cleared.yearId).toBeUndefined();
      expect(cleared.yearMin).toBeUndefined();
      expect(cleared.yearMax).toBeUndefined();
    });

    it('counts the year ranges back from the current year, with no year left out', () => {
      expect(buildEquipmentYearRanges(2026)).toEqual([
        { id: 'all', label: 'الكل', min: '', max: '' },
        { id: 'y1', label: '2024 وأحدث', min: '2024', max: '' },
        { id: 'y2', label: '2021 - 2023', min: '2021', max: '2023' },
        { id: 'y3', label: '2017 - 2020', min: '2017', max: '2020' },
        { id: 'y4', label: 'أقدم من 2017', min: '1900', max: '2016' },
      ]);
    });

    it('sends no upper bound for the newest year range', () => {
      const newest = EQUIPMENT_YEAR_RANGES.find(({ id }) => id === 'y1')!;
      const filters = applyEquipmentFilter({}, 'year', 'y1');
      expect(buildEquipmentQueryParams(filters)).toEqual({ limit: 30, yearMin: Number(newest.min) });
    });

    it.each(EQUIPMENT_YEAR_RANGES.map((range) => [range.id]))('names the year filter that the %s range applied', (id) => {
      expect(getEquipmentYearRange(applyEquipmentFilter({}, 'year', id))?.id).toBe(id);
    });

    it('names no range for the bounds of the sheet slider', () => {
      expect(getEquipmentYearRange({ yearMin: '2001', yearMax: '2002' })).toBeUndefined();
    });

    it('applies hours range and clears on all', () => {
      const res = applyEquipmentFilter({}, 'hours', 'h1');
      expect(res.hoursId).toBe('h1');
      expect(res.hoursMin).toBe('0');
      expect(res.hoursMax).toBe('1000');

      const cleared = applyEquipmentFilter(res, 'hours', 'all');
      expect(cleared.hoursId).toBeUndefined();
      expect(cleared.hoursMin).toBeUndefined();
      expect(cleared.hoursMax).toBeUndefined();
    });

    it('applies governorate selection and clears wilayaId, city, governorate', () => {
      const initial: EquipmentFilterState = {
        governorateId: 1,
        wilayaId: 101,
        city: 'قديم',
        governorate: 'قديم',
      };
      const res = applyEquipmentFilter(initial, 'governorate', '2');
      expect(res.governorateId).toBe(2);
      expect(res.wilayaId).toBeUndefined();
      expect(res.city).toBeUndefined();
      expect(res.governorate).toBeUndefined();
    });
  });
});
