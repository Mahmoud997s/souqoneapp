import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { Typography, lineHeightFor } from '../../constants/typography'
import { ModalToastHost } from './ModalToastHost'
import { locationsApi } from '../../api/locations'
import { GovernorateRef, WilayaRef } from '../../types/location.types'
import { logWarn } from '../../utils/safeLog'
import { normalizeArabic } from '../../utils/arabicNormalize'
import { GlassPickerButton } from './GlassPickerButton'

const NOTCHED_FIELD_HEIGHT = 50
const NOTCHED_HORIZONTAL_PADDING = 14
const NOTCHED_LABEL_TOP_OFFSET = -9
const NOTCHED_CHEVRON_SIZE = 16
const NOTCHED_MAX_FONT_MULTIPLIER = 1.3

interface NotchedPickerFieldProps {
  testID: string
  label: string
  displayLabel: string
  hasValue: boolean
  isLoading: boolean
  isDisabled?: boolean
  error?: string
  onPress: () => void
  wrapperStyle?: StyleProp<ViewStyle>
}

function NotchedPickerField({
  testID,
  label,
  displayLabel,
  hasValue,
  isLoading,
  isDisabled = false,
  error,
  onPress,
  wrapperStyle,
}: NotchedPickerFieldProps) {
  return (
    <View style={[s.notchedFieldWrapper, wrapperStyle]}>
      <View style={s.notchedWrap}>
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            s.notchedBox,
            error ? s.notchedBoxError : null,
            isDisabled ? s.notchedBoxDisabled : null,
            pressed ? s.notchedBoxPressed : null,
          ]}
          onPress={onPress}
        >
          <Text
            style={[s.notchedValue, !hasValue && s.notchedPlaceholder]}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
          >
            {displayLabel}
          </Text>
          <View style={s.notchedChevronWrap}>
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons
                name="chevron-down"
                size={NOTCHED_CHEVRON_SIZE}
                color={error ? Colors.error : Colors.textMuted}
              />
            )}
          </View>
        </Pressable>
        <Text
          pointerEvents="none"
          testID={`${testID}-notched-label`}
          maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
          style={[s.notchedLabel, error ? s.notchedLabelError : null]}
        >
          {label}
        </Text>
      </View>
      {error ? (
        <Text
          testID={`${testID}-error`}
          style={s.notchedErrorTxt}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={NOTCHED_MAX_FONT_MULTIPLIER}
        >
          {error}
        </Text>
      ) : null}
    </View>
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
  fieldStyle?: 'glass' | 'notched'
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

  useEffect(() => {
    fetchGovernorates()
  }, [])

  useEffect(() => {
    if (governorateId) {
      fetchWilayas(governorateId)
    } else {
      setWilayas([])
    }
  }, [governorateId])

  const fetchGovernorates = async () => {
    setIsLoadingGovs(true)
    try {
      const govs = await locationsApi.getGovernorates()
      setGovernorates(govs)
    } catch (error) {
      logWarn('GovWilayaSelect:Governorates', error)
    } finally {
      setIsLoadingGovs(false)
    }
  }

  const fetchWilayas = async (govId: number) => {
    setIsLoadingWilayas(true)
    try {
      const wils = await locationsApi.getWilayas(govId)
      setWilayas(wils)
    } catch (error) {
      logWarn('GovWilayaSelect:Wilayas', error)
    } finally {
      setIsLoadingWilayas(false)
    }
  }

  const handleOpenGovernorate = () => {
    setSearchQuery('')
    setModalType('governorate')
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
  }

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
  const isNotched = fieldStyle === 'notched'

  return (
    <View
      testID={isRow ? 'gov-wilaya-row' : undefined}
      style={isRow ? s.rowContainer : s.container}
    >
      {isNotched ? (
        <>
          <NotchedPickerField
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
            <NotchedPickerField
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

      {/* ── Bottom Sheet Modal (Profile Unified Scale) ── */}
      <Modal
        visible={modalType !== null}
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
                    : 'اختر الولاية أو المدينة المناسبة لموقع إعلانك'}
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
                <View style={s.emptyBox}>
                  <Ionicons name="search-outline" size={32} color={Colors.slateMuted} />
                  <Text style={s.emptyText}>لم يتم العثور على نتائج مطابقة</Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
        {modalType !== null && <ModalToastHost />}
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
  notchedFieldWrapper: {
    gap: Spacing.space1,
    width: '100%',
  },
  notchedWrap: {
    position: 'relative',
    width: '100%',
  },
  notchedBox: {
    height: NOTCHED_FIELD_HEIGHT,
    minHeight: NOTCHED_FIELD_HEIGHT,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: NOTCHED_HORIZONTAL_PADDING,
    opacity: 1,
  },
  notchedBoxError: {
    borderColor: Colors.error,
  },
  notchedBoxDisabled: {
    opacity: 0.6,
    backgroundColor: Colors.neutralBorder,
  },
  notchedBoxPressed: {
    opacity: 0.7,
  },
  notchedLabel: {
    ...RTLText,
    position: 'absolute',
    top: NOTCHED_LABEL_TOP_OFFSET,
    start: Spacing.space3,
    zIndex: 2,
    paddingHorizontal: Spacing.space1,
    backgroundColor: Colors.surfaceAlt,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  notchedLabelError: {
    color: Colors.error,
  },
  notchedValue: {
    ...RTLText,
    flex: 1,
    minWidth: 0,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  notchedPlaceholder: {
    color: Colors.placeholder,
  },
  notchedChevronWrap: {
    marginStart: Spacing.space1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notchedErrorTxt: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
    textAlign: 'left',
    marginTop: 2,
    marginStart: 2,
  },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 17,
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  placeholder: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.slateMuted,
  },

  /* ── Bottom Sheet Styles (Matching Profile Location Modal) ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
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
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: Colors.slateHeading,
    writingDirection: 'rtl',
    textAlign: 'left',
  },
  modalSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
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
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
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
    fontFamily: 'Almarai_400Regular',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.slateDark,
    writingDirection: 'rtl',
    textAlign: 'left',
  },
  listItemTextSelected: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.primary,
  },
  listItemSubText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    lineHeight: 14,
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.slateMuted,
    writingDirection: 'rtl',
  },
})
