import React, { useEffect, useMemo, useState } from 'react'
import { View, Text, TextInput, StyleSheet } from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { RTLText, RTLTextInput } from '../../../constants/rtl'
import { OMAN_GOVERNORATES_INDEXED } from '../../../constants/locations'
import { FilterBottomSheetLayout } from '../../../components/ui/FilterBottomSheetLayout'
import { FilterChip } from '../../../components/ui/FilterChip'
import { FilterSection } from '../../../components/ui/FilterSection'
import { searchApi, type SearchParams } from '../../../api/search'
import { useDebounce } from '../../../hooks/useDebounce'
import { useFilterLocations } from '../../../hooks/useFilterLocations'
import { normalizeSearchEnvelope } from '../../../hooks/useSearchLogic'
import { searchQueryKeys } from '../../../hooks/searchQueryKeys'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'
import { ALL_SEARCH_TAB_ID, entityTypeForTab, supportsSearchFilter, type SearchTabId } from '../../../utils/search/searchTypes'
import { searchConditionFor, searchConditionOptions } from '../../../utils/search/searchConditions'
import { DEAL_TYPE_LABELS } from '../../../constants/options/dealType'
import { AVAILABLE_NOW_FILTER_LABEL } from '../../../constants/operators'

export const PRICE_RANGE_ERROR = 'الحد الأدنى لا يمكن أن يكون أكبر من الحد الأعلى'

export const SEARCH_DEAL_TYPE_OPTIONS = [
  { value: 'ALL', label: 'الكل' },
  { value: 'SALE', label: DEAL_TYPE_LABELS.SALE },
  { value: 'RENTAL', label: DEAL_TYPE_LABELS.RENTAL },
] as const

const COUNT_PROBE_DEBOUNCE_MS = 400

/** Draft values of the sheet, kept as the raw strings of the route params. */
export interface SearchFilterDraft {
  minPrice: string
  maxPrice: string
  condition: string
  dealType?: string
  /** Operators tab only: keep operators available for work now. */
  availableNow?: boolean
  governorateId: string
  wilayaId?: string
}

export const EMPTY_SEARCH_FILTER_DRAFT: SearchFilterDraft = {
  minPrice: '',
  maxPrice: '',
  condition: 'ALL',
  dealType: 'ALL',
  availableNow: false,
  governorateId: '',
  wilayaId: '',
}

function toNumber(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const value = Number(trimmed)
  return Number.isNaN(value) ? undefined : value
}

/** True when both prices are set and the minimum is above the maximum. */
export function isPriceRangeInvalid(draft: SearchFilterDraft): boolean {
  const min = toNumber(draft.minPrice)
  const max = toNumber(draft.maxPrice)
  return min !== undefined && max !== undefined && min > max
}

export function hasActiveFilterDraft(draft: SearchFilterDraft): boolean {
  return Boolean(
    draft.minPrice.trim() ||
    draft.maxPrice.trim() ||
    (draft.condition && draft.condition !== 'ALL') ||
    (draft.dealType && draft.dealType !== 'ALL') ||
    draft.availableNow ||
    draft.governorateId ||
    draft.wilayaId
  )
}

/**
 * The search tab route params produced by the sheet:
 * category, q, minPrice, maxPrice, condition, dealType, availableNow, governorateId, wilayaId.
 */
export function buildSearchFilterRouteParams(
  draft: SearchFilterDraft,
  context: { category?: string; q?: string }
): Record<string, string> {
  const params: Record<string, string> = {}
  if (context.category) params.category = context.category
  if (context.q) params.q = context.q
  const min = toNumber(draft.minPrice)
  const max = toNumber(draft.maxPrice)
  if (min !== undefined) params.minPrice = String(min)
  if (max !== undefined) params.maxPrice = String(max)
  if (draft.condition && draft.condition !== 'ALL') params.condition = draft.condition
  if (draft.dealType && draft.dealType !== 'ALL') params.dealType = draft.dealType
  if (draft.availableNow) params.availableNow = 'true'
  if (draft.governorateId) {
    params.governorateId = draft.governorateId
    if (draft.wilayaId) params.wilayaId = draft.wilayaId
  }
  return params
}

/**
 * The limit=1 count probe for the draft filters, or null when no count should be shown:
 * «الكل» (multi-section view has no single total) or an invalid range.
 */
export function buildSearchCountProbeParams(
  draft: SearchFilterDraft,
  context: { category: SearchTabId; q?: string }
): SearchParams | null {
  // «الكل» has no entity type, so it never gets a probe.
  const entityType = entityTypeForTab(context.category)
  if (!entityType || isPriceRangeInvalid(draft)) return null
  const params: SearchParams = { entityType, page: 1, limit: 1 }
  const q = context.q?.trim()
  if (q) params.q = q
  const min = toNumber(draft.minPrice)
  const max = toNumber(draft.maxPrice)
  if (min !== undefined) params.minPrice = min
  if (max !== undefined) params.maxPrice = max
  const condition = searchConditionFor(context.category, draft.condition)
  if (condition) params.condition = condition
  if (draft.dealType && draft.dealType !== 'ALL' && supportsSearchFilter(context.category, 'dealType')) {
    params.dealType = draft.dealType
  }
  if (draft.availableNow && supportsSearchFilter(context.category, 'availableNow')) {
    params.availableNow = true
  }
  if (draft.governorateId) {
    params.governorateId = Number(draft.governorateId)
    if (draft.wilayaId) params.wilayaId = Number(draft.wilayaId)
  }
  return params
}

interface SearchFiltersSheetProps {
  visible: boolean
  /** Closes the sheet without applying. */
  onClose: () => void
  category: SearchTabId
  query?: string
  initialDraft: SearchFilterDraft
}

/**
 * SearchFiltersSheet (D-451 §4): the search tab filters on the shared browse sheet
 * (FilterBottomSheetLayout + FilterSection + FilterChip + its ResetFilterButton).
 * Apply and reset navigate to the search tab with the same params as before.
 */
export function SearchFiltersSheet({
  visible,
  onClose,
  category,
  query,
  initialDraft,
}: SearchFiltersSheetProps) {
  const [draft, setDraft] = useState<SearchFilterDraft>(initialDraft)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (visible) {
      setDraft(initialDraft)
      setErrorMsg(null)
    }
    // Re-seed only when the sheet opens; initialDraft is a fresh object on every parent render.
  }, [visible])

  const updateDraft = (patch: Partial<SearchFilterDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  const govIdNum = draft.governorateId ? Number(draft.governorateId) : undefined
  const { wilayas } = useFilterLocations(
    govIdNum && Number.isFinite(govIdNum) ? govIdNum : undefined,
    visible
  )
  const conditionOptions = [{ value: 'ALL', label: 'الكل' }, ...searchConditionOptions(category)]
  const showCondition = conditionOptions.length > 1
  const showListingType = supportsSearchFilter(category, 'dealType')
  const showAvailableNow = supportsSearchFilter(category, 'availableNow')

  const selectGovernorate = (nextGovId: string) => {
    setDraft((prev) => ({
      ...prev,
      governorateId: nextGovId,
      wilayaId: prev.governorateId === nextGovId ? prev.wilayaId : '',
    }))
  }

  const updatePrice = (key: 'minPrice' | 'maxPrice', value: string) => {
    updateDraft({ [key]: value })
    if (errorMsg) setErrorMsg(null)
  }

  const routeContext = { category: category === ALL_SEARCH_TAB_ID ? undefined : category, q: query }

  const probeParams = useMemo(
    () => (visible ? buildSearchCountProbeParams(draft, { category, q: query }) : null),
    [visible, draft, category, query]
  )
  const debouncedProbeParams = useDebounce(probeParams, COUNT_PROBE_DEBOUNCE_MS)
  const { data: resultsCount } = useQuery<number | null>({
    queryKey: searchQueryKeys.resultsCount(debouncedProbeParams ?? {}),
    queryFn: async () => {
      if (!debouncedProbeParams) return null
      const res = await searchApi.search(debouncedProbeParams)
      const total = parseListEnvelope<unknown>(normalizeSearchEnvelope(res.data)).meta?.total
      return typeof total === 'number' ? total : null
    },
    enabled: Boolean(debouncedProbeParams),
    staleTime: 30 * 1000,
  })
  const shownCount = probeParams && debouncedProbeParams === probeParams && typeof resultsCount === 'number'
    ? resultsCount
    : undefined

  const navigateToSearch = (params: Record<string, string>) => {
    router.navigate({ pathname: '/(tabs)/search', params })
  }

  const handleApply = () => {
    if (isPriceRangeInvalid(draft)) {
      setErrorMsg(PRICE_RANGE_ERROR)
      return
    }
    setErrorMsg(null)
    navigateToSearch(buildSearchFilterRouteParams(draft, routeContext))
  }

  const handleReset = () => {
    setDraft(EMPTY_SEARCH_FILTER_DRAFT)
    setErrorMsg(null)
    navigateToSearch(buildSearchFilterRouteParams(EMPTY_SEARCH_FILTER_DRAFT, routeContext))
  }

  return (
    <FilterBottomSheetLayout
      visible={visible}
      onClose={onClose}
      hasActiveFilters={hasActiveFilterDraft(draft)}
      onClear={handleReset}
      onApply={handleApply}
      resultsCount={shownCount}
    >
      <View style={s.body}>
        <FilterSection title="نطاق السعر (ر.ع)">
          <View style={s.priceRow}>
            <TextInput
              testID="search-filter-min-price"
              style={[s.input, Boolean(errorMsg) && s.inputError]}
              placeholder="الحد الأدنى"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={draft.minPrice}
              onChangeText={(val) => updatePrice('minPrice', val)}
              {...RTLTextInput}
            />
            <Text style={s.dash}>-</Text>
            <TextInput
              testID="search-filter-max-price"
              style={[s.input, Boolean(errorMsg) && s.inputError]}
              placeholder="الحد الأعلى"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={draft.maxPrice}
              onChangeText={(val) => updatePrice('maxPrice', val)}
              {...RTLTextInput}
            />
          </View>
          {errorMsg ? (
            <Text testID="search-filter-price-error" style={s.errorText}>
              {errorMsg}
            </Text>
          ) : null}
        </FilterSection>

        {showListingType ? (
          <FilterSection title="نوع الإعلان">
            <View style={s.chipsRow}>
              {SEARCH_DEAL_TYPE_OPTIONS.map((option) => (
                <FilterChip
                  key={option.value}
                  label={option.label}
                  isActive={(draft.dealType || 'ALL') === option.value}
                  onPress={() => updateDraft({ dealType: option.value })}
                />
              ))}
            </View>
          </FilterSection>
        ) : null}

        {showAvailableNow ? (
          <FilterSection title="التوفر">
            <View style={s.chipsRow}>
              <FilterChip
                label="الكل"
                isActive={!draft.availableNow}
                onPress={() => updateDraft({ availableNow: false })}
              />
              <FilterChip
                label={AVAILABLE_NOW_FILTER_LABEL}
                isActive={draft.availableNow === true}
                onPress={() => updateDraft({ availableNow: true })}
              />
            </View>
          </FilterSection>
        ) : null}

        {showCondition ? (
          <FilterSection title="الحالة">
            <View style={s.chipsRow}>
              {conditionOptions.map((option) => (
                <FilterChip
                  key={option.value}
                  label={option.label}
                  isActive={draft.condition === option.value}
                  onPress={() => updateDraft({ condition: option.value })}
                />
              ))}
            </View>
          </FilterSection>
        ) : null}

        <FilterSection title="الموقع (المحافظة)">
          <View style={s.chipsRow}>
            <FilterChip
              label="كل المحافظات"
              isActive={!draft.governorateId}
              onPress={() => selectGovernorate('')}
            />
            {OMAN_GOVERNORATES_INDEXED.map((gov) => {
              const id = String(gov.id)
              const isActive = draft.governorateId === id
              return (
                <FilterChip
                  key={gov.id}
                  label={gov.nameAr}
                  isActive={isActive}
                  onPress={() => selectGovernorate(isActive ? '' : id)}
                />
              )
            })}
          </View>
        </FilterSection>

        <FilterSection title="الولاية">
          {!draft.governorateId ? (
            <Text testID="search-filter-wilaya-disabled" style={s.wilayaHint}>
              اختر المحافظة أولاً لتفعيل اختيار الولاية
            </Text>
          ) : (
            <View style={s.chipsRow}>
              <FilterChip
                label="كل الولايات"
                isActive={!draft.wilayaId}
                onPress={() => updateDraft({ wilayaId: '' })}
              />
              {wilayas.map((w) => {
                const id = String(w.id)
                const isActive = draft.wilayaId === id
                return (
                  <FilterChip
                    key={w.id}
                    label={w.nameAr}
                    isActive={isActive}
                    onPress={() => updateDraft({ wilayaId: isActive ? '' : id })}
                  />
                )
              })}
            </View>
          )}
        </FilterSection>
      </View>
    </FilterBottomSheetLayout>
  )
}

const s = StyleSheet.create({
  body: {
    gap: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.text,
    backgroundColor: Colors.slateSurface,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  dash: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 18,
    lineHeight: 24,
    color: Colors.slateSecondary,
  },
  errorText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.error,
    ...RTLText,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wilayaHint: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    ...RTLText,
  },
})
