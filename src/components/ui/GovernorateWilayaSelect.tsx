import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Fonts, InputTypography, Typography } from '../../constants/typography'
import { ModalToastHost } from './ModalToastHost'
import { locationsApi } from '../../api/locations'
import { GovernorateRef, WilayaRef } from '../../types/location.types'
import { logWarn } from '../../utils/safeLog'
import { toastService } from '../../store/toastStore'
import { normalizeArabic } from '../../utils/arabicNormalize'
import { GlassPickerButton } from './GlassPickerButton'
import { LabeledPickerField } from './LabeledPickerField'
import { PickSheet } from './PickSheet'
import { RowPicker } from './RowPicker'
import { FormIcon } from './FormIcon'

interface RowsSheetProps {
  isOpen: boolean
  isCity: boolean
  places: readonly (GovernorateRef | WilayaRef)[]
  selectedId?: number | null
  isLoading: boolean
  onClose: () => void
  onPick: (place: GovernorateRef | WilayaRef) => void
}

function RowsSheet({ isOpen, isCity, places, selectedId, isLoading, onClose, onPick }: RowsSheetProps) {
  return (
    <PickSheet
      testID="location"
      isOpen={isOpen}
      title={isCity ? 'اختر الولاية' : 'اختر المحافظة'}
      items={places.map((place) => ({ id: String(place.id), label: place.nameAr }))}
      selected={selectedId ? String(selectedId) : undefined}
      searchPlaceholder={isCity ? 'ابحث عن اسم الولاية...' : 'ابحث عن اسم المحافظة...'}
      isLoading={isLoading}
      onClose={onClose}
      onPick={(id) => {
        const place = places.find((entry) => String(entry.id) === id)
        if (place) onPick(place)
      }}
    />
  )
}

interface GovernorateWilayaSelectProps {
  governorateId?: number | null
  wilayaId?: number | null
  onLocationChange: (govId: number, wilId: number, govNameAr: string, wilNameAr: string) => void
  showCity?: boolean
  govLabelText?: string
  cityLabelText?: string
  govError?: string
  cityError?: string
  fallbackGovName?: string
  fallbackCityName?: string
  layout?: 'stacked' | 'row'
  fieldStyle?: 'glass' | 'labeled' | 'rows'
  /** What the wilaya list says it is choosing for. */
  citySubtitle?: string
}

export function GovernorateWilayaSelect({
  governorateId,
  wilayaId,
  onLocationChange,
  showCity = true,
  govLabelText = 'المحافظة',
  cityLabelText = 'الولاية / المدينة',
  govError,
  cityError,
  fallbackGovName,
  fallbackCityName,
  layout = 'stacked',
  fieldStyle = 'glass',
  citySubtitle = 'اختر الولاية أو المدينة المناسبة لموقع إعلانك',
}: GovernorateWilayaSelectProps) {
  const insets = useSafeAreaInsets()
  const [modalType, setModalType] = useState<'governorate' | 'city' | null>(null)
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [governorates, setGovernorates] = useState<GovernorateRef[]>([])
  const [wilayas, setWilayas] = useState<WilayaRef[]>([])
  const [isLoadingGovs, setIsLoadingGovs] = useState(false)
  const [isLoadingWilayas, setIsLoadingWilayas] = useState(false)

  // Derived labels for UI
  const activeGov = governorates.find((g) => g.id === governorateId)
  const activeCity = wilayas.find((w) => w.id === wilayaId)

  const govDisplayLabel = activeGov?.nameAr || fallbackGovName || 'اختر المحافظة'
  const cityDisplayLabel = activeCity?.nameAr || fallbackCityName || 'اختر الولاية'

  // The governorate the latest wilaya request was for, so that a slow answer for another is dropped.
  const wantedGovernorate = useRef<number | null | undefined>(governorateId)

  useEffect(() => {
    fetchGovernorates()
  }, [])

  useEffect(() => {
    wantedGovernorate.current = governorateId
    setWilayas([])
    if (governorateId) fetchWilayas(governorateId)
  }, [governorateId])

  const fetchGovernorates = async () => {
    setIsLoadingGovs(true)
    try {
      const govs = await locationsApi.getGovernorates()
      setGovernorates(govs)
    } catch (error) {
      logWarn('GovWilayaSelect:Governorates', error)
      toastService.show({ kind: 'error', title: 'تعذر تحميل قائمة المحافظات' })
    } finally {
      setIsLoadingGovs(false)
    }
  }

  const fetchWilayas = async (govId: number) => {
    setIsLoadingWilayas(true)
    try {
      const wils = await locationsApi.getWilayas(govId)
      if (wantedGovernorate.current === govId) setWilayas(wils)
    } catch (error) {
      logWarn('GovWilayaSelect:Wilayas', error)
      toastService.show({ kind: 'error', title: 'تعذر تحميل قائمة الولايات' })
    } finally {
      if (wantedGovernorate.current === govId) setIsLoadingWilayas(false)
    }
  }

  const handleOpenGovernorate = () => {
    setSearchQuery('')
    setModalType('governorate')
    // A list that could not be read is asked for again when it is opened.
    if (governorates.length === 0 && !isLoadingGovs) fetchGovernorates()
  }

  const handleOpenCity = () => {
    if (!governorateId) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
      setSearchQuery('')
      setModalType('governorate')
      return
    }
    setSearchQuery('')
    setModalType('city')
    if (wilayas.length === 0 && !isLoadingWilayas) fetchWilayas(governorateId)
  }

  /** What this component's own sheet shows; the rows use the forms' sheet instead. */
  const ownSheet = fieldStyle === 'rows' ? null : modalType

  const handleSelect = (item: GovernorateRef | WilayaRef) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (modalType === 'governorate') {
      const g = item as GovernorateRef
      onLocationChange(g.id, 0, g.nameAr, '')
      setModalType('city')
    } else if (modalType === 'city') {
      const w = item as WilayaRef
      const parentGov = activeGov || governorates.find((g) => g.id === governorateId)
      const govName = parentGov?.nameAr || ''
      const govId = governorateId || 0
      onLocationChange(govId, w.id, govName, w.nameAr)
      setModalType(null)
    }
  }

  const currentList = React.useMemo(() => {
    const list = modalType === 'governorate' ? governorates : wilayas
    if (!searchQuery.trim()) return list
    const q = normalizeArabic(searchQuery)
    return list.filter((item) => {
      const nameArNorm = normalizeArabic(item.nameAr || '')
      const nameEnNorm = (item.nameEn || '').toLowerCase()
      return nameArNorm.includes(q) || nameEnNorm.includes(searchQuery.toLowerCase().trim())
    })
  }, [modalType, governorates, wilayas, searchQuery])

  const isRow = layout === 'row'
  const isLabeled = fieldStyle === 'labeled'

  return (
    <View
      testID={isRow ? 'gov-wilaya-row' : undefined}
      style={isRow ? s.rowContainer : s.container}
    >
      {fieldStyle === 'rows' ? (
        <>
          <RowPicker
            hasError={Boolean(govError || cityError)}
            rows={[
              {
                testID: 'gov-picker-btn',
                label: `${govLabelText} *`,
                value: governorateId ? govDisplayLabel : undefined,
                placeholder: 'اختر المحافظة',
                lead: <FormIcon name="pin" color={Colors.primaryStrong} />,
                onPress: handleOpenGovernorate,
                isLoading: isLoadingGovs,
              },
              {
                testID: 'wilaya-picker-btn',
                label: `${cityLabelText} *`,
                value: wilayaId ? cityDisplayLabel : undefined,
                placeholder: governorateId ? 'اختر الولاية' : 'اختر المحافظة أولاً',
                lead: <FormIcon name="pin" color={Colors.primaryStrong} />,
                onPress: handleOpenCity,
                isLoading: isLoadingWilayas,
              },
            ]}
          />
          {govError || cityError ? <Text style={s.errorTxt}>{govError || cityError}</Text> : null}
        </>
      ) : isLabeled ? (
        <>
          <LabeledPickerField
            testID="gov-picker-btn"
            label={govLabelText}
            displayLabel={govDisplayLabel}
            hasValue={Boolean(governorateId)}
            isLoading={isLoadingGovs}
            error={govError}
            onPress={handleOpenGovernorate}
            wrapperStyle={isRow ? s.rowFieldWrapper : undefined}
          />
          {showCity && (
            <LabeledPickerField
              testID="wilaya-picker-btn"
              label={cityLabelText}
              displayLabel={cityDisplayLabel}
              hasValue={Boolean(wilayaId)}
              isLoading={isLoadingWilayas}
              isDisabled={!governorateId}
              error={cityError}
              onPress={handleOpenCity}
              wrapperStyle={isRow ? s.rowFieldWrapper : undefined}
            />
          )}
        </>
      ) : (
        <>
          {/* ── 1. Governorate Field ── */}
          <View style={[s.fieldWrapper, isRow && s.rowFieldWrapper]}>
            <Text style={s.label}>{govLabelText} *</Text>
            <GlassPickerButton
              testID="gov-picker-btn"
              active={Boolean(activeGov)}
              error={Boolean(govError)}
              style={s.compactBox}
              onPress={handleOpenGovernorate}
            >
              <View style={s.iconWrapStart}>
                {isLoadingGovs ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color={govError ? Colors.error : activeGov ? Colors.primary : Colors.slateMuted}
                  />
                )}
              </View>
              <View style={s.inputContent}>
                <Text style={[s.inputText, !governorateId && s.placeholder]} numberOfLines={1}>
                  {govDisplayLabel}
                </Text>
              </View>
              <View style={s.iconWrapEnd}>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={govError ? Colors.error : activeGov ? Colors.primary : Colors.slateMuted}
                />
              </View>
            </GlassPickerButton>
            {govError ? <Text style={s.errorTxt}>{govError}</Text> : null}
          </View>

          {/* ── 2. Wilaya / City Field ── */}
          {showCity && (
            <View style={[s.fieldWrapper, isRow && s.rowFieldWrapper]}>
              <Text style={s.label}>{cityLabelText} *</Text>
              <GlassPickerButton
                testID="wilaya-picker-btn"
                active={Boolean(activeCity)}
                error={Boolean(cityError)}
                style={[s.compactBox, !activeGov && s.dimmedBox]}
                onPress={handleOpenCity}
              >
                <View style={s.iconWrapStart}>
                  {isLoadingWilayas ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Ionicons
                      name="business-outline"
                      size={18}
                      color={
                        cityError
                          ? Colors.error
                          : !activeGov
                          ? Colors.slateBorderStrong
                          : activeCity
                          ? Colors.primary
                          : Colors.slateMuted
                      }
                    />
                  )}
                </View>
                <View style={s.inputContent}>
                  <Text
                    style={[
                      s.inputText,
                      !wilayaId && s.placeholder,
                      !activeGov && { color: Colors.slateMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {cityDisplayLabel}
                  </Text>
                </View>
                <View style={s.iconWrapEnd}>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={
                      cityError
                        ? Colors.error
                        : !activeGov
                        ? Colors.slateBorderStrong
                        : activeCity
                        ? Colors.primary
                        : Colors.slateMuted
                    }
                  />
                </View>
              </GlassPickerButton>
              {cityError ? <Text style={s.errorTxt}>{cityError}</Text> : null}
            </View>
          )}
        </>
      )}

      {/* The rows open the forms' own sheet; the other looks keep the one below. */}
      {fieldStyle === 'rows' ? (
        <RowsSheet
          isOpen={modalType !== null}
          isCity={modalType === 'city'}
          places={modalType === 'city' ? wilayas : governorates}
          selectedId={modalType === 'city' ? wilayaId : governorateId}
          isLoading={modalType === 'city' ? isLoadingWilayas : isLoadingGovs}
          onClose={() => setModalType(null)}
          onPick={handleSelect}
        />
      ) : null}

      {/* ── Bottom Sheet Modal (Profile Unified Scale) ── */}
      <Modal
        visible={ownSheet !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setModalType(null)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {/* Handle Bar */}
            <View style={s.handleBar} />

            {/* Header */}
            <View style={s.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.modalTitle}>
                  {modalType === 'governorate' ? 'اختر المحافظة' : `اختر الولاية (${govDisplayLabel})`}
                </Text>
                <Text style={s.modalSubtitle}>
                  {modalType === 'governorate'
                    ? 'حدد المحافظة لعرض الولايات التابعة لها'
                    : citySubtitle}
                </Text>
              </View>
              <TouchableOpacity
                style={s.modalCloseBtn}
                onPress={() => setModalType(null)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={24} color={Colors.slateMuted} />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={s.searchBox}>
              <Ionicons name="search" size={17} color={Colors.slateMuted} style={{ marginEnd: 8 }} />
              <TextInput
                style={s.searchInput}
                placeholder={
                  modalType === 'governorate' ? 'ابحث عن اسم المحافظة...' : 'ابحث عن اسم الولاية...'
                }
                placeholderTextColor={Colors.slateMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                textAlign="right"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close" size={16} color={Colors.slateMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Locations List */}
            <FlatList
              data={currentList}
              keyExtractor={(item: any) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.listContent}
              renderItem={({ item }) => {
                const label = item.nameAr
                const isSelected =
                  modalType === 'governorate'
                    ? governorateId === item.id
                    : wilayaId === item.id

                return (
                  <TouchableOpacity
                    style={[s.listItem, isSelected && s.listItemSelected]}
                    activeOpacity={0.7}
                    onPress={() => handleSelect(item)}
                  >
                    <View style={s.listItemLeft}>
                      <View style={[s.radioCircle, isSelected && s.radioCircleSelected]}>
                        {isSelected && <Ionicons name="checkmark" size={12} color={Colors.white} />}
                      </View>
                    </View>

                    <View style={s.listItemContent}>
                      <Text style={[s.listItemText, isSelected && s.listItemTextSelected]}>
                        {label}
                      </Text>
                      {item.nameEn ? (
                        <Text style={s.listItemSubText}>{item.nameEn}</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                )
              }}
              ListEmptyComponent={
                (modalType === 'governorate' ? isLoadingGovs : isLoadingWilayas) ? (
                  <View style={s.emptyBox}>
                    <ActivityIndicator color={Colors.primary} />
                  </View>
                ) : (
                  <View style={s.emptyBox}>
                    <Ionicons name="search-outline" size={32} color={Colors.slateMuted} />
                    <Text style={s.emptyText}>لم يتم العثور على نتائج مطابقة</Text>
                  </View>
                )
              }
            />
          </View>
        </KeyboardAvoidingView>
        {ownSheet !== null && <ModalToastHost />}
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    gap: 12,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: Spacing.space3,
    alignItems: 'flex-start',
    width: '100%',
  },
  fieldWrapper: {
    gap: 5,
  },
  rowFieldWrapper: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    ...Typography.small.bold,
    color: Colors.slateBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  compactBox: {
    height: 46,
    minHeight: 46,
  },
  dimmedBox: {
    opacity: 0.6,
  },
  errorTxt: {
    ...Typography.tiny.bold,
    color: Colors.error,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  iconWrapStart: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapEnd: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContent: {
    flex: 1,
    marginStart: 8,
    justifyContent: 'center',
  },
  inputText: {
    ...Typography.label.bold,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  placeholder: {
    ...Typography.label.regular,
    color: Colors.slateMuted,
  },

  /* ── Bottom Sheet Styles (Matching Profile Location Modal) ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.page,
    borderTopStartRadius: 20,
    borderTopEndRadius: 20,
    maxHeight: '80%',
  },
  handleBar: {
    width: 38,
    height: 4,
    backgroundColor: Colors.slateBorderStrong,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slateSubtleBg,
  },
  modalTitle: {
    ...Typography.lead.heavy,
    color: Colors.slateHeading,
    writingDirection: 'rtl',
    textAlign: 'left',
  },
  modalSubtitle: {
    ...Typography.tiny.regular,
    color: Colors.slateText,
    writingDirection: 'rtl',
    textAlign: 'left',
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  searchBox: {
    marginHorizontal: 14,
    marginVertical: 8,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...InputTypography.label.regular,
    color: Colors.slateHeading,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  listContent: {
    paddingBottom: 24,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slateSurface,
  },
  listItemSelected: {
    backgroundColor: Colors.infoSoftBg,
  },
  listItemLeft: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listItemContent: {
    flex: 1,
    marginStart: 8,
  },
  listItemText: {
    ...Typography.body.regular,
    color: Colors.slateDark,
    writingDirection: 'rtl',
    textAlign: 'left',
  },
  listItemTextSelected: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  listItemSubText: {
    ...Typography.tiny.regular,
    color: Colors.slateMuted,
    writingDirection: 'ltr',
    textAlign: 'left',
    marginTop: 1,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.slateBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  radioCircleSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 6,
  },
  emptyText: {
    ...Typography.label.bold,
    color: Colors.slateMuted,
    writingDirection: 'rtl',
  },
})
