import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, View, TouchableOpacity, Text, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFilterLocations } from '../../hooks/useFilterLocations';
import { 
  PART_CONDITIONS, 
  PART_CATEGORIES,
  PART_ORIGINALITY_OPTIONS,
  PART_WARRANTY_OPTIONS,
  VEHICLE_TYPE_FILTER_OPTIONS,
  PARTS_SORT_OPTIONS 
} from '../../constants/parts';
import { getDealTypeOptions } from '../../constants/options/dealType';
import { useBrands } from '../../hooks/useCars';
import { FilterSection } from '../ui/FilterSection';
import { DropdownSelector } from '../ui/DropdownSelector';
import { RangeSlider } from '../ui/RangeSlider';
import { NestedSearchableList } from '../ui/NestedSearchableList';
import { FilterBottomSheetLayout, FILTER_SHEET_DEFAULT_TITLE } from '../ui/FilterBottomSheetLayout';
import { getBrandLogo } from '../../constants/brandLogos';
import { PartsFilterState } from '../../types/filters.types';
import { Colors } from '../../constants/colors';
import { InputTypography, Typography } from '../../constants/typography';
import { formatRtlPlaceholder } from '../../utils/wizardHelpers';
import { formatNumberWestern } from '../../utils/numberFormat';

const DEAL_TYPE_OPTIONS = getDealTypeOptions('parts').map(({ value, label }) => ({ id: value, label }));

interface PartsFilterBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  initialFilters: PartsFilterState;
  onApplyFilters: (filters: PartsFilterState) => void;
  resultsCount?: number;
}

export function PartsFilterBottomSheet({
  visible,
  onClose,
  initialFilters,
  onApplyFilters,
  resultsCount,
}: PartsFilterBottomSheetProps) {
  const [filters, setFilters] = useState<PartsFilterState>({ ...initialFilters });
  const [activeSelector, setActiveSelector] = useState<'make' | 'gov' | 'city' | 'category' | 'dealType' | 'condition' | 'originality' | 'warranty' | 'vehicleType' | 'sort' | null>(null);
  const [showMore, setShowMore] = useState(false);
  const { governorates, wilayas } = useFilterLocations(filters.governorateId, visible);

  const { data: brands } = useBrands();
  const hasActiveFilters = Object.keys(filters).length > 0;

  useEffect(() => {
    if (visible) {
      setFilters({ ...initialFilters });
      setShowMore(false);
      setActiveSelector(null);
    }
  }, [visible, initialFilters]);

  const updateFilter = <K extends keyof PartsFilterState>(key: K, value: PartsFilterState[K]) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'governorateId') next.wilayaId = undefined;
      return next;
    });
  };

  const updateFilters = (updates: Partial<PartsFilterState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...updates };
      if ('governorateId' in updates) next.wilayaId = undefined;
      return next;
    });
  };

  const handleApply = () => {
    const cleaned: PartsFilterState = { ...filters };
    if (cleaned.priceMin === '0') delete cleaned.priceMin;
    if (cleaned.priceMax === '3000') delete cleaned.priceMax;

    (Object.keys(cleaned) as (keyof PartsFilterState)[]).forEach((k) => {
      if (cleaned[k] === undefined || cleaned[k] === '') delete cleaned[k];
    });

    onApplyFilters(cleaned);
    onClose();
  };

  const onClearFilters = () => {
    const cleared: PartsFilterState = {};
    setFilters(cleared);
    setActiveSelector(null);
  };



  const selectedGov = governorates.find((g) => g.id === filters.governorateId);
  const govData = governorates.map(g => ({ id: String(g.id), label: g.nameAr }));
  const cityData = wilayas.map(c => ({ id: String(c.id), label: c.nameAr }));

  const makeData = useMemo(
    () =>
      (brands ?? [])
        .filter((b) => Boolean(b.name?.trim()))
        .map((b) => ({
          id: b.id,
          label: b.nameAr || b.name,
          value: b.name,
          image: getBrandLogo(b.slug || b.id),
        })),
    [brands]
  );

  const selectedMakeLabel = useMemo(() => {
    if (!filters.make) return undefined;
    const lower = filters.make.toLowerCase();
    const match = makeData.find(
      (m) => m.value.toLowerCase() === lower || m.id === filters.makeId
    );
    return match ? match.label : filters.make;
  }, [filters.make, filters.makeId, makeData]);


  const categoryData = PART_CATEGORIES.map(c => ({ id: c.id, label: c.label }));
  const conditionData = PART_CONDITIONS.map(c => ({ id: c.id, label: c.label }));
  const originalityData = PART_ORIGINALITY_OPTIONS.map(o => ({ id: String(o.value), label: o.label }));
  const sortData = PARTS_SORT_OPTIONS.map(s => ({ id: s.id, label: s.label }));

  let nestedContent = null;
  let title = FILTER_SHEET_DEFAULT_TITLE;

  if (activeSelector === 'make') {
    title = "اختر الماركة المتوافقة";
    nestedContent = (
      <NestedSearchableList
        data={makeData}
        selectedValue={filters.makeId}
        onSelect={(option: { id: string; label: string } | null) => {
          if (option) {
            const matched = makeData.find((m) => m.id === option.id);
            if (matched) {
              updateFilters({ makeId: matched.id, make: matched.value });
            }
          } else {
            updateFilters({ makeId: undefined, make: undefined });
          }
          setActiveSelector(null);
        }}
        placeholder="ابحث عن ماركة..."
      />
    );
  } else if (activeSelector === 'gov') {
    title = "اختر المحافظة";
    nestedContent = (
      <NestedSearchableList
        data={govData}
        selectedValue={filters.governorateId ? String(filters.governorateId) : undefined}
        onSelect={(option) => {
          if (option) {
            updateFilter('governorateId', parseInt(option.id, 10));
            updateFilter('governorate', option.label);
          } else {
            updateFilter('governorateId', undefined);
            updateFilter('governorate', undefined);
          }
          setActiveSelector(null);
        }}
        placeholder="ابحث عن محافظة..."
      />
    );
  } else if (activeSelector === 'city') {
    title = "اختر الولاية";
    nestedContent = (
      <NestedSearchableList
        data={cityData}
        selectedValue={filters.wilayaId ? String(filters.wilayaId) : undefined}
        onSelect={(option) => {
          if (option) {
            updateFilter('wilayaId', parseInt(option.id, 10));
            updateFilter('city', option.label);
          } else {
            updateFilter('wilayaId', undefined);
            updateFilter('city', undefined);
          }
          setActiveSelector(null);
        }}
        placeholder="ابحث عن ولاية..."
      />
    );
  } else if (activeSelector === 'category') {
    title = "قسم القطعة";
    nestedContent = (
      <NestedSearchableList
        data={categoryData}
        selectedValue={filters.category}
        onSelect={(opt) => { updateFilter('category', opt?.id); setActiveSelector(null); }}
        hideSearch
      />
    );
  } else if (activeSelector === 'dealType') {
    title = "نوع الإعلان";
    nestedContent = (
      <NestedSearchableList
        data={DEAL_TYPE_OPTIONS}
        selectedValue={filters.dealType}
        onSelect={(opt) => { updateFilter('dealType', opt?.id); setActiveSelector(null); }}
        hideSearch
      />
    );
  } else if (activeSelector === 'condition') {
    title = "حالة القطعة";
    nestedContent = (
      <NestedSearchableList
        data={conditionData}
        selectedValue={filters.condition}
        onSelect={(opt) => { updateFilter('condition', opt?.id); setActiveSelector(null); }}
        hideSearch
      />
    );
  } else if (activeSelector === 'originality') {
    title = "الأصالة والنوع";
    nestedContent = (
      <NestedSearchableList
        data={originalityData}
        selectedValue={filters.isOriginal !== undefined ? String(filters.isOriginal) : undefined}
        onSelect={(opt) => { 
          updateFilter('isOriginal', opt ? opt.id === 'true' : undefined); 
          setActiveSelector(null); 
        }}
        hideSearch
      />
    );
  } else if (activeSelector === 'warranty') {
    title = "الضمان";
    nestedContent = (
      <NestedSearchableList
        data={PART_WARRANTY_OPTIONS.map((o) => ({ id: String(o.value), label: o.label }))}
        selectedValue={filters.hasWarranty !== undefined ? String(filters.hasWarranty) : undefined}
        onSelect={(opt) => { 
          updateFilter('hasWarranty', opt ? opt.id === 'true' : undefined); 
          setActiveSelector(null); 
        }}
        hideSearch
      />
    );
  } else if (activeSelector === 'vehicleType') {
    title = "نوع المركبة المتوافقة";
    nestedContent = (
      <NestedSearchableList
        data={VEHICLE_TYPE_FILTER_OPTIONS}
        selectedValue={filters.compatibleVehicleType}
        onSelect={(opt) => { 
          updateFilter('compatibleVehicleType', opt ? opt.id : undefined); 
          setActiveSelector(null); 
        }}
        hideSearch
      />
    );
  } else if (activeSelector === 'sort') {
    title = "ترتيب النتائج";
    nestedContent = (
      <NestedSearchableList
        data={sortData}
        selectedValue={filters.sortBy ? PARTS_SORT_OPTIONS.find(s => s.sortBy === filters.sortBy && s.sortOrder === filters.sortOrder)?.id : undefined}
        onSelect={(opt) => {
          if (opt) {
            const selected = PARTS_SORT_OPTIONS.find(s => s.id === opt.id);
            if (selected) {
               updateFilters({ sortBy: selected.sortBy, sortOrder: selected.sortOrder });
            }
          } else {
            updateFilters({ sortBy: undefined, sortOrder: undefined });
          }
          setActiveSelector(null);
        }}
        hideSearch
      />
    );
  }

  const mainContent = (
    <>
      <FilterSection title="ترتيب النتائج">
        <DropdownSelector
          value={PARTS_SORT_OPTIONS.find(s => s.sortBy === filters.sortBy && s.sortOrder === filters.sortOrder)?.label}
          placeholder="الترتيب الافتراضي"
          onPress={() => setActiveSelector('sort')}
        />
      </FilterSection>

      <FilterSection title="القطعة">
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <DropdownSelector
              value={PART_CATEGORIES.find(c => c.id === filters.category)?.label}
              placeholder="قسم القطعة"
              onPress={() => setActiveSelector('category')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DropdownSelector
              value={selectedMakeLabel}
              placeholder="الماركة المتوافقة"
              onPress={() => setActiveSelector('make')}
            />
          </View>
        </View>
      </FilterSection>

      <FilterSection title="الموقع">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <DropdownSelector
              value={selectedGov ? selectedGov.nameAr : undefined}
              placeholder="المحافظة"
              onPress={() => setActiveSelector('gov')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DropdownSelector
              value={wilayas.find(w => w.id === filters.wilayaId)?.nameAr}
              placeholder="الولاية"
              onPress={() => setActiveSelector('city')}
            />
          </View>
        </View>
      </FilterSection>

      <FilterSection title="نطاق السعر (ر.ع)">
        <RangeSlider
          min={0}
          max={3000}
          step={50}
          initialLow={filters.priceMin ? parseInt(filters.priceMin) : 0}
          initialHigh={filters.priceMax ? parseInt(filters.priceMax) : 3000}
          onValuesChangeFinish={(vals) => {
            updateFilter('priceMin', vals[0].toString());
            updateFilter('priceMax', vals[1].toString());
          }}
          suffix="ر.ع"
          formatValue={formatNumberWestern}
        />
      </FilterSection>

      {!showMore ? (
        <TouchableOpacity style={s.moreBtn} onPress={() => setShowMore(true)} activeOpacity={0.7}>
          <Text style={s.moreBtnText}>المزيد من الفلاتر</Text>
          <Ionicons name="chevron-down-outline" size={20} color={Colors.primary} />
        </TouchableOpacity>
      ) : (
        <>
          <FilterSection title="نوع الإعلان">
            <DropdownSelector
              value={DEAL_TYPE_OPTIONS.find(o => o.id === filters.dealType)?.label}
              placeholder="الكل"
              onPress={() => setActiveSelector('dealType')}
            />
          </FilterSection>

          <FilterSection title="الأصالة والنوع">
            <DropdownSelector
              value={filters.isOriginal !== undefined ? PART_ORIGINALITY_OPTIONS.find(o => o.value === filters.isOriginal)?.label : undefined}
              placeholder="الكل"
              onPress={() => setActiveSelector('originality')}
            />
          </FilterSection>

          <FilterSection title="حالة القطعة">
            <DropdownSelector
              value={PART_CONDITIONS.find(c => c.id === filters.condition)?.label}
              placeholder="الكل"
              onPress={() => setActiveSelector('condition')}
            />
          </FilterSection>

          <FilterSection title="الضمان">
            <DropdownSelector
              value={filters.hasWarranty !== undefined ? PART_WARRANTY_OPTIONS.find(o => o.value === filters.hasWarranty)?.label : undefined}
              placeholder="الكل"
              onPress={() => setActiveSelector('warranty')}
            />
          </FilterSection>

          <FilterSection title="نوع المركبة المتوافقة">
            <DropdownSelector
              value={filters.compatibleVehicleType ? VEHICLE_TYPE_FILTER_OPTIONS.find(o => o.id === filters.compatibleVehicleType)?.label : undefined}
              placeholder="الكل"
              onPress={() => setActiveSelector('vehicleType')}
            />
          </FilterSection>

          <FilterSection title="رقم القطعة (Part Number / OEM)">
            <View style={s.inputContainer}>
              <Ionicons name="barcode-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={s.input}
                placeholder={formatRtlPlaceholder('مثال: 90915-YZZD2')}
                placeholderTextColor={Colors.textMuted}
                value={filters.partNumber || ''}
                onChangeText={(val) => updateFilter('partNumber', val || undefined)}
              />
              {filters.partNumber ? (
                <TouchableOpacity onPress={() => updateFilter('partNumber', undefined)}>
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </FilterSection>
        </>
      )}
    </>
  );

  return (
    <FilterBottomSheetLayout
      visible={visible}
      onClose={onClose}
      title={title}
      hasActiveFilters={hasActiveFilters}
      onClear={onClearFilters}
      onApply={activeSelector ? () => setActiveSelector(null) : handleApply}
      applyLabel={activeSelector ? 'تأكيد الاختيار' : undefined}
      resultsCount={activeSelector ? undefined : resultsCount}
      isNested={!!activeSelector}
      onBack={() => setActiveSelector(null)}
    >
      {nestedContent ? nestedContent : mainContent}
    </FilterBottomSheetLayout>
  );
}

const s = StyleSheet.create({
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    backgroundColor: Colors.slateSurface,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
  },
  moreBtnText: {
    ...Typography.body.bold,
    color: Colors.primary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 44,
    gap: 6,
  },
  input: {
    flex: 1,
    ...InputTypography.small.regular,
    color: Colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    height: '100%',
  },
});
