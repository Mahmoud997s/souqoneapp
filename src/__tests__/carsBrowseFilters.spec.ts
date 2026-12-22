import {
  decodeSearchParam,
  parseCarsFiltersFromParams,
  mergeCarsRouteParams,
  clearCarsMake,
  clearCarsQuickFilter,
  applyCarsQuickFilter,
  buildCarsQueryParams,
  countCarsActiveFilters,
  type CarsFilterState,
} from '../utils/browse-filters/carsBrowseFilters';
import { CARS_QUERY_ALLOWED_KEYS } from '../types/contracts/carsQuery';
import { BODY_TYPES as ALL_CAR_BODY_TYPES, BROWSE_BODY_TYPES } from '../constants/cars';
import { BODY_TYPES as FILTER_BODY_TYPES } from '../constants/filters';
import { buildQuickFilterDropdownData } from '../utils/browse-filters/quickFilterDropdown';

describe('Cars Browse Filter Logic & Contract', () => {
  it('defaults to empty filters when no query params are present', () => {
    const filters = parseCarsFiltersFromParams({});
    expect(filters).toEqual({});
    expect(Object.keys(filters).length).toBe(0);
    expect(filters.dealType).toBeUndefined();
    expect(filters.condition).toBeUndefined();
  });

  it('maps "used" type strictly to condition=USED without forcing dealType=SALE', () => {
    const filters = parseCarsFiltersFromParams({ type: 'used' });
    expect(filters).toEqual({ condition: 'USED' });
    expect(filters.dealType).toBeUndefined();
  });

  it('maps "new" type strictly to condition=NEW without forcing dealType=SALE', () => {
    const filters = parseCarsFiltersFromParams({ type: 'new' });
    expect(filters).toEqual({ condition: 'NEW' });
    expect(filters.dealType).toBeUndefined();
  });

  it('maps dealType=SALE to dealType=SALE', () => {
    const filters = parseCarsFiltersFromParams({ dealType: 'SALE' });
    expect(filters).toEqual({ dealType: 'SALE' });
    expect(filters.condition).toBeUndefined();
  });

  it('maps dealType=RENTAL to dealType=RENTAL', () => {
    expect(parseCarsFiltersFromParams({ dealType: 'RENTAL' })).toEqual({ dealType: 'RENTAL' });
  });

  it('maps dealType=WANTED to dealType=WANTED', () => {
    const filters = parseCarsFiltersFromParams({ dealType: 'WANTED' });
    expect(filters).toEqual({ dealType: 'WANTED' });
  });

  it('guards against array route params from Expo Router (takes first non-empty string)', () => {
    const filters = parseCarsFiltersFromParams({
      type: ['', 'used', 'new'],
      condition: ['  ', 'USED', 'NEW'],
      make: ['', 'Toyota', 'Honda'],
      brandId: ['', 'b-1', 'b-2'],
    });
    expect(filters.condition).toBe('USED');
    expect(filters.make).toBe('Toyota');
    expect(filters.makeId).toBe('b-1');
  });

  it('merges incoming route params without blowing away existing filter state (G-07)', () => {
    const existing = {
      priceMin: '5000',
      priceMax: '12000',
      governorateId: 1,
    };
    const incoming = { make: 'Toyota', brandId: 'toyota-123' };
    const merged = mergeCarsRouteParams(existing, incoming);
    expect(merged.priceMin).toBe('5000');
    expect(merged.priceMax).toBe('12000');
    expect(merged.governorateId).toBe(1);
    expect(merged.make).toBe('Toyota');
    expect(merged.makeId).toBe('toyota-123');
  });

  describe('F-03: clearCarsMake and cascading model/trim removal', () => {
    it('clears make, makeId, model, modelId, and trim in one clearMake operation', () => {
      const state = {
        make: 'Toyota',
        makeId: 'toyota-id',
        model: 'Land Cruiser',
        modelId: 'lc-id',
        trim: 'VXR',
        priceMax: '30000',
      };
      const cleared = clearCarsMake(state);
      expect(cleared.make).toBeUndefined();
      expect(cleared.makeId).toBeUndefined();
      expect(cleared.model).toBeUndefined();
      expect(cleared.modelId).toBeUndefined();
      expect(cleared.trim).toBeUndefined();
      expect(cleared.priceMax).toBe('30000');
    });

    it('clearCarsQuickFilter("make") delegates to clearCarsMake and clears model and trim', () => {
      const state = {
        make: 'Nissan',
        makeId: 'nissan-id',
        model: 'Patrol',
        modelId: 'patrol-id',
        trim: 'Platinum',
      };
      const cleared = clearCarsQuickFilter(state, 'make');
      expect(cleared.make).toBeUndefined();
      expect(cleared.makeId).toBeUndefined();
      expect(cleared.model).toBeUndefined();
      expect(cleared.modelId).toBeUndefined();
      expect(cleared.trim).toBeUndefined();
    });

    it('buildCarsQueryParams after clearing make leaves no model or trim in emitted params', () => {
      const state = {
        make: 'Toyota',
        makeId: 'toyota-id',
        model: 'Camry',
        modelId: 'camry-id',
        trim: 'GLX',
      };
      const cleared = clearCarsQuickFilter(state, 'make');
      const query = buildCarsQueryParams(cleared, '');
      expect(query.make).toBeUndefined();
      expect(query.model).toBeUndefined();
      expect(query.trim).toBeUndefined();
    });

    it('maps USED condition to conditions=USED,LIKE_NEW,GOOD,FAIR,POOR (D5)', () => {
      const query = buildCarsQueryParams({ condition: 'USED' }, '');
      expect(query.conditions).toBe('USED,LIKE_NEW,GOOD,FAIR,POOR');
      expect(query.condition).toBeUndefined();

      const newQuery = buildCarsQueryParams({ condition: 'NEW' }, '');
      expect(newQuery.condition).toBe('NEW');
      expect(newQuery.conditions).toBeUndefined();
    });
  });

  describe('countCarsActiveFilters', () => {
    it('calculates activeFiltersCount correctly without double counting make', () => {
      const filters = { makeId: 'toyota', make: 'Toyota' };
      const selectedBrandId = 'toyota';
      expect(countCarsActiveFilters(filters, selectedBrandId)).toBe(1);
    });
  });

  describe('decodeSearchParam', () => {
    it('returns empty string when search param is absent or undefined', () => {
      expect(decodeSearchParam(undefined)).toBe('');
      expect(decodeSearchParam('')).toBe('');
      expect(decodeSearchParam('   ')).toBe('');
    });

    it('returns trimmed search query when plain text is provided', () => {
      expect(decodeSearchParam('كامري')).toBe('كامري');
      expect(decodeSearchParam('  تويوتا لاندكروزر  ')).toBe('تويوتا لاندكروزر');
    });

    it('decodes URL-encoded Arabic characters correctly', () => {
      expect(decodeSearchParam('%D8%AA%D9%88%D9%8A%D9%88%D8%AA%D8%A7')).toBe('تويوتا');
      expect(decodeSearchParam('%D9%86%D9%8A%D8%B3%D8%A7%D9%86%20%D8%A8%D8%A7%D8%AA%D8%B1%D9%88%D9%84')).toBe('نيسان باترول');
    });
  });

  it('ignores the featured and isPremium route params, which the cars API rejects', () => {
    expect(parseCarsFiltersFromParams({ featured: 'true', isPremium: 'true' })).toStrictEqual({});
  });

  describe('CarsQuery Contract Allow-list', () => {
    it.each([
      ['no filters', {}, { limit: 30 }],
      ['empty strings', { make: '', model: '', yearMin: '', condition: '', bodyType: '' }, { limit: 30 }],
      ['one unparseable bound', { priceMin: '5000', priceMax: 'abc' }, { limit: 30, priceMin: 5000 }],
      ['a zero wilaya', { governorateId: 1, wilayaId: 0 }, { limit: 30, governorateId: 1 }],
      ['the used condition', { condition: 'USED' }, { limit: 30, conditions: 'USED,LIKE_NEW,GOOD,FAIR,POOR' }],
      ['a sort only', { sortBy: 'price' }, { limit: 30, sortBy: 'price' }],
    ])('adds no key for unset filters: %s', (_case, filters, expected) => {
      expect(buildCarsQueryParams(filters)).toStrictEqual(expected);
    });

    it('sends every API filter and nothing else when every FilterState key is set', () => {
      const everyKey: Required<CarsFilterState> = {
        dealType: 'SALE',
        sortBy: 'price',
        sortOrder: 'asc',
        priceMin: '5000',
        priceMax: '15000',
        yearMin: '2020',
        yearMax: '2024',
        mileageMin: '1000',
        mileageMax: '50000',
        makeId: 'make-id',
        make: 'Toyota',
        modelId: 'model-id',
        model: 'Camry',
        trim: 'GLX',
        governorate: 'مسقط',
        city: 'السيب',
        governorateId: 1,
        wilayaId: 10,
        transmission: 'MANUAL',
        condition: 'NEW',
        bodyType: 'SEDAN',
        fuelType: 'PETROL',
        priceId: 'price-preset',
      };

      const query = buildCarsQueryParams(everyKey, 'كامري');

      const allowed = new Set<string>(CARS_QUERY_ALLOWED_KEYS);
      expect(Object.keys(query).filter((key) => !allowed.has(key))).toEqual([]);
      expect(query).toStrictEqual({
        limit: 30,
        search: 'كامري',
        make: 'Toyota',
        model: 'Camry',
        trim: 'GLX',
        yearMin: 2020,
        yearMax: 2024,
        priceMin: 5000,
        priceMax: 15000,
        mileageMin: 1000,
        mileageMax: 50000,
        fuelType: 'PETROL',
        transmission: 'MANUAL',
        condition: 'NEW',
        bodyType: 'SEDAN',
        governorateId: 1,
        wilayaId: 10,
        dealType: 'SALE',
        sortBy: 'price',
        sortOrder: 'asc',
      });
    });

    it('emits ONLY keys present in the CarsQuery allow-list', () => {
      const complexFilters = {
        make: 'Toyota',
        makeId: 'toyota-id', // Internal: should NOT be emitted
        model: 'Camry',
        modelId: 'camry-id', // Internal: should NOT be emitted
        priceId: 'p-1', // Internal: should NOT be emitted
        priceMin: '5000',
        priceMax: '15000',
        yearMin: '2020',
        yearMax: '2024',
        bodyType: 'SEDAN',
        governorateId: 1,
        wilayaId: 10,
        governorate: 'مسقط', // Internal: should NOT be emitted
        city: 'السيب', // Internal: should NOT be emitted
        sortBy: 'price',
        sortOrder: 'asc',
      };

      const query = buildCarsQueryParams(complexFilters, 'لكزس', undefined, 20);
      const emittedKeys = Object.keys(query);

      const allowedSet = new Set<string>(CARS_QUERY_ALLOWED_KEYS);
      emittedKeys.forEach((key) => {
        expect(allowedSet.has(key)).toBe(true);
      });

      expect(query.search).toBe('لكزس');
      expect(query.limit).toBe(20);
      expect('makeId' in query).toBe(false);
      expect('modelId' in query).toBe(false);
      expect('priceId' in query).toBe(false);
      expect('city' in query).toBe(false);
      expect('governorate' in query).toBe(false);
    });
  });

  describe('body type browse tiles and filter options (contract v2)', () => {
    it('excludes removed values from BODY_TYPES, browse tiles, and filter options', () => {
      expect(ALL_CAR_BODY_TYPES.some((b) => b.value === 'CONVERTIBLE')).toBe(false);
      expect(BROWSE_BODY_TYPES.some((b) => b.value === 'CONVERTIBLE')).toBe(false);
      expect(BROWSE_BODY_TYPES.some((b) => b.value === 'MINIVAN')).toBe(false);
      expect(FILTER_BODY_TYPES.some((b) => b.value === 'CONVERTIBLE')).toBe(false);
      expect(FILTER_BODY_TYPES.some((b) => b.value === 'MINIVAN')).toBe(false);
    });

    it('quick chip type options equal BROWSE_BODY_TYPES and resolve canonical Arabic label', () => {
      const dropdown = buildQuickFilterDropdownData({
        activeDropdown: 'type',
        filters: { bodyType: 'SEDAN' },
        vertical: 'cars',
      });
      expect(dropdown?.options).toEqual(
        BROWSE_BODY_TYPES.map((b) => ({ id: b.value, label: b.label })),
      );
      expect(dropdown?.selectedId).toBe('SEDAN');
      expect(BROWSE_BODY_TYPES.find((b) => b.value === 'SEDAN')?.label).toBe('سيدان');
    });
  });
});
