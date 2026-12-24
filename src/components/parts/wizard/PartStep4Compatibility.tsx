import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { Colors } from '../../../constants/colors'
import { VEHICLE_TYPE_LABELS } from '../../../constants/parts'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { WizardCard } from '../../ui/WizardCard'
import { WizardSelectField, formatWizardMultiSummary } from '../../ui/WizardSelectField'
import { GlassInputShell } from '../../ui/GlassInputShell'
import { GlassPickerButton } from '../../ui/GlassPickerButton'
import { WizardOptionChip } from '../../wizard/WizardOptionChip'
import { SearchableSelectModal, SelectOption } from '../../ui/SearchableSelectModal'
import { MultiSelectSearchModal, MultiSelectOption } from '../../ui/MultiSelectSearchModal'
import { buildListingYears, MIN_LISTING_YEAR_BY_SECTION } from '../../../utils/listingYear'
import { PartStep4Props } from '../../../types/partForm.types'
import { CompatibleVehicleType } from '../../../store/partWizardStore'
import { carsApi, CarBrand, CarModelItem } from '../../../api/cars'
import { logError } from '../../../utils/safeLog'

const VEHICLE_TYPE_OPTIONS: { id: CompatibleVehicleType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'CAR', label: VEHICLE_TYPE_LABELS.CAR, icon: 'car-outline' },
  { id: 'BUS', label: VEHICLE_TYPE_LABELS.BUS, icon: 'bus-outline' },
  { id: 'EQUIPMENT', label: VEHICLE_TYPE_LABELS.EQUIPMENT, icon: 'construct-outline' },
]

export function PartStep4Compatibility({
  formData,
  errors,
  onUpdateField,
}: PartStep4Props) {
  const [brands, setBrands] = useState<CarBrand[]>([])
  const [fetchedModels, setFetchedModels] = useState<CarModelItem[]>([])
  const [customModelInput, setCustomModelInput] = useState('')

  const [selectModal, setSelectModal] = useState<{
    visible: boolean
    title: string
    data: SelectOption[]
    selectedValue?: string
    onSelect: (opt: SelectOption | null) => void
  }>({ visible: false, title: '', data: [], selectedValue: undefined, onSelect: () => {} })

  const [multiSelectModal, setMultiSelectModal] = useState<{
    visible: boolean
    title: string
    data: MultiSelectOption[]
    selectedValues: string[]
    onConfirm: (selectedIds: string[]) => void
  }>({ visible: false, title: '', data: [], selectedValues: [], onConfirm: () => {} })

  useEffect(() => {
    carsApi.getBrands().then(setBrands).catch(err => logError('PartStep4:Brands', err))
  }, [])

  useEffect(() => {
    if (formData.compatibleMakes.length === 0 || formData.compatibleMakes.includes('all')) {
      setFetchedModels([])
      return
    }
    const brandIds = formData.compatibleMakes
      .map((make) => {
        const lower = make.toLowerCase()
        const found = brands.find(
          (b) => b.name.toLowerCase() === lower || b.id === make
        )
        return found?.id
      })
      .filter((id): id is string => Boolean(id))

    if (brandIds.length === 0) {
      setFetchedModels([])
      return
    }

    Promise.allSettled(
      brandIds.map((brandId) => carsApi.getModels(brandId))
    ).then((results) => {
      const all = results
        .filter((r): r is PromiseFulfilledResult<CarModelItem[]> => r.status === 'fulfilled')
        .flatMap((r) => r.value)
      const deduped = Array.from(new Map(all.map((m) => [m.name, m])).values())
      setFetchedModels(deduped)
    })
  }, [formData.compatibleMakes, brands])

  const yearOptions = useMemo(() => buildListingYears(MIN_LISTING_YEAR_BY_SECTION.parts).map(String), [])

  const toggleVehicleType = (id: CompatibleVehicleType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const current = formData.compatibleVehicleTypes
    const next = current.includes(id)
      ? current.filter((v) => v !== id)
      : [...current, id]
    onUpdateField('compatibleVehicleTypes', next)

    if (id === 'CAR' && current.includes('CAR')) {
      onUpdateField('compatibleMakes', [])
      onUpdateField('compatibleModels', [])
    }
  }

  const isAllMakes = formData.compatibleMakes.includes('all')

  const toggleAllMakes = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (isAllMakes) {
      onUpdateField('compatibleMakes', [])
    } else {
      onUpdateField('compatibleMakes', ['all'])
      onUpdateField('compatibleModels', [])
    }
  }

  const makeOptions = useMemo(
    () => brands.map((b) => ({ id: b.name, label: b.nameAr || b.name })),
    [brands]
  )

  const openMakesModal = () => {
    if (isAllMakes) return
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setMultiSelectModal({
      visible: true,
      title: 'اختر الماركات المتوافقة',
      data: makeOptions,
      selectedValues: formData.compatibleMakes.filter((m) => m !== 'all'),
      onConfirm: (selectedNames) => {
        onUpdateField('compatibleMakes', selectedNames)
        onUpdateField('compatibleModels', [])
      },
    })
  }

  const handleRemoveMake = (makeId: string) => {
    const updated = formData.compatibleMakes.filter((m) => m !== makeId)
    onUpdateField('compatibleMakes', updated)
    onUpdateField('compatibleModels', [])
  }

  const openModelsModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setMultiSelectModal({
      visible: true,
      title: 'اختر الموديلات المتوافقة',
      data: fetchedModels.map((m) => ({ id: m.name, label: m.nameAr || m.name })),
      selectedValues: formData.compatibleModels,
      onConfirm: (selectedNames) => {
        const fetchedNames = new Set(fetchedModels.map((m) => m.name))
        const customExisting = formData.compatibleModels.filter((name) => !fetchedNames.has(name))
        const merged = Array.from(new Set([...selectedNames, ...customExisting]))
        onUpdateField('compatibleModels', merged)
      },
    })
  }

  const handleAddCustomModel = (textToAdd?: string) => {
    const val = typeof textToAdd === 'string' ? textToAdd : customModelInput
    const trimmed = val.trim()
    if (!trimmed) return
    if (!formData.compatibleModels.includes(trimmed)) {
      onUpdateField('compatibleModels', [...formData.compatibleModels, trimmed])
    }
    setCustomModelInput('')
  }

  const handleRemoveModel = (modelName: string) => {
    onUpdateField(
      'compatibleModels',
      formData.compatibleModels.filter((m) => m !== modelName)
    )
  }

  const openYearFromModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setSelectModal({
      visible: true,
      title: 'سنة الصنع (من)',
      data: yearOptions.map((y) => ({ id: y, label: y })),
      selectedValue: formData.yearFrom?.toString(),
      onSelect: (opt) => {
        if (!opt) return
        onUpdateField('yearFrom', Number(opt.id))
      },
    })
  }

  const openYearToModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setSelectModal({
      visible: true,
      title: 'سنة الصنع (إلى)',
      data: yearOptions.map((y) => ({ id: y, label: y })),
      selectedValue: formData.yearTo?.toString(),
      onSelect: (opt) => {
        if (!opt) return
        onUpdateField('yearTo', Number(opt.id))
      },
    })
  }

  const isCarSelected = formData.compatibleVehicleTypes.includes('CAR')
  const specificMakes = formData.compatibleMakes.filter((m) => m !== 'all')

  return (
    <View style={s.stepWrap}>
      {/* 1. Note Banner */}
      <View style={s.infoBanner}>
        <Ionicons name="information-circle-outline" size={20} color={Colors.primary} />
        <Text style={s.infoBannerTxt}>
          حدد توافق القطعة لمساعدة المشترين في العثور عليها بسهولة (جميع الحقول في هذه الخطوة اختيارية).
        </Text>
      </View>

      {/* 2. Vehicle Types */}
      <WizardCard title="نوع المركبة المتوافقة">
        <WizardSelectField
          glass
          testID="part-vehicle-types-select"
          multiple
          values={formData.compatibleVehicleTypes}
          placeholder="اختر نوع المركبة المتوافقة"
          formatMultiSummary={(count) =>
            formatWizardMultiSummary(count, 'نوع واحد محدد', 'نوعان محددان', 'أنواع محددة')
          }
          options={VEHICLE_TYPE_OPTIONS.map((opt) => ({
            value: opt.id,
            label: opt.label,
            testID: `vehicle-type-${opt.id}`,
          }))}
          onToggle={(val) => toggleVehicleType(val as CompatibleVehicleType)}
        />
      </WizardCard>

      {/* 3. Compatible Makes */}
      {isCarSelected && (
        <WizardCard title="الماركات المتوافقة">
          <View style={s.makesWrapper}>
            <WizardOptionChip
              testID="all-makes-chip"
              label="متوافق مع جميع الماركات"
              icon={isAllMakes ? 'checkmark-circle' : 'radio-button-off'}
              selected={isAllMakes}
              onPress={toggleAllMakes}
            />

            {!isAllMakes && (
              <>
                <GlassPickerButton
                  onPress={openMakesModal}
                  testID="open-makes-modal-btn"
                >
                  <View style={s.selectorContent}>
                    <Text style={[s.selectorText, specificMakes.length === 0 && s.placeholder]} numberOfLines={1}>
                      {specificMakes.length > 0
                        ? `تم اختيار ${specificMakes.length} ماركة`
                        : 'اختر الماركات المتوافقة'}
                    </Text>
                  </View>
                  <View style={s.selectorIconWrap}>
                    <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
                  </View>
                </GlassPickerButton>

                {specificMakes.length > 0 && (
                  <View style={s.pillsWrap} testID="selected-makes-pills">
                    {specificMakes.map((makeValue) => {
                      const lower = makeValue.toLowerCase()
                      const brand = brands.find(
                        (b) => b.name.toLowerCase() === lower || b.id === makeValue
                      )
                      const label = brand ? brand.nameAr || brand.name : makeValue
                      return (
                        <View key={makeValue} style={s.pillItem} testID={`make-pill-${makeValue}`}>
                          <Text style={s.pillItemTxt}>{label}</Text>
                          <TouchableOpacity
                            onPress={() => handleRemoveMake(makeValue)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            testID={`remove-make-${makeValue}`}
                          >
                            <Ionicons name="close-circle" size={16} color={Colors.error} />
                          </TouchableOpacity>
                        </View>
                      )
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        </WizardCard>
      )}

      {/* 4. Compatible Models */}
      {isCarSelected && specificMakes.length > 0 && !isAllMakes && (
        <WizardCard title="الموديلات المتوافقة">
          <View style={s.modelsWrapper}>
            {fetchedModels.length > 0 && (
              <GlassPickerButton
                onPress={openModelsModal}
                testID="open-models-modal-btn"
              >
                <View style={s.selectorContent}>
                  <Text style={[s.selectorText, formData.compatibleModels.length === 0 && s.placeholder]} numberOfLines={1}>
                    {formData.compatibleModels.length > 0
                      ? `تم اختيار / إضافة ${formData.compatibleModels.length} موديل`
                      : 'اختر الموديلات من القائمة'}
                  </Text>
                </View>
                <View style={s.selectorIconWrap}>
                  <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
                </View>
              </GlassPickerButton>
            )}

            {/* Free-text custom model input */}
            <GlassInputShell style={s.addModelWrap}>
              <TextInput
                style={s.modelInput}
                placeholder="إضافة موديل يدوي..."
                placeholderTextColor={Colors.textMuted}
                value={customModelInput}
                onChangeText={setCustomModelInput}
                textAlign="right"
                maxLength={40}
                onSubmitEditing={() => handleAddCustomModel()}
                testID="custom-model-input"
              />
              <TouchableOpacity
                style={s.modelAddBtn}
                onPress={() => handleAddCustomModel()}
                disabled={!customModelInput.trim()}
                testID="add-custom-model-btn"
              >
                <Ionicons
                  name="add"
                  size={22}
                  color={customModelInput.trim() ? Colors.primary : Colors.border}
                />
              </TouchableOpacity>
            </GlassInputShell>

            {formData.compatibleModels.length > 0 && (
              <View style={s.pillsWrap} testID="selected-models-pills">
                {formData.compatibleModels.map((modelName) => (
                  <View key={modelName} style={s.pillItem} testID={`model-pill-${modelName}`}>
                    <Text style={s.pillItemTxt}>{modelName}</Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveModel(modelName)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      testID={`remove-model-${modelName}`}
                    >
                      <Ionicons name="close-circle" size={16} color={Colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        </WizardCard>
      )}

      {/* 5. Year Range */}
      <WizardCard title="سنة الصنع (من - إلى)">
        <View style={s.rowFields}>
          <View style={s.flex1}>
            <Text style={s.label}>من سنة</Text>
            <GlassPickerButton
              error={Boolean(errors.yearFrom)}
              onPress={openYearFromModal}
              testID="year-from-btn"
            >
              <View style={s.selectorContent}>
                <Text style={[s.selectorText, !formData.yearFrom && s.placeholder]}>
                  {formData.yearFrom ? String(formData.yearFrom) : 'اختر السنة'}
                </Text>
              </View>
              <View style={s.selectorIconWrap}>
                <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
              </View>
            </GlassPickerButton>
          </View>

          <View style={s.flex1}>
            <Text style={s.label}>إلى سنة</Text>
            <GlassPickerButton
              error={Boolean(errors.yearTo)}
              onPress={openYearToModal}
              testID="year-to-btn"
            >
              <View style={s.selectorContent}>
                <Text style={[s.selectorText, !formData.yearTo && s.placeholder]}>
                  {formData.yearTo ? String(formData.yearTo) : 'اختر السنة'}
                </Text>
              </View>
              <View style={s.selectorIconWrap}>
                <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
              </View>
            </GlassPickerButton>
          </View>
        </View>
        {errors.yearFrom ? <Text style={s.inlineErrorTxt} testID="year-from-error">{errors.yearFrom}</Text> : null}
        {errors.yearTo ? <Text style={s.inlineErrorTxt} testID="year-to-error">{errors.yearTo}</Text> : null}
      </WizardCard>

      {/* Year Single Select Modal */}
      <SearchableSelectModal
        visible={selectModal.visible}
        onClose={() => setSelectModal((prev) => ({ ...prev, visible: false }))}
        title={selectModal.title}
        data={selectModal.data}
        selectedValue={selectModal.selectedValue}
        onSelect={selectModal.onSelect}
      />

      {/* Multi Select Search Modal for Makes / Models */}
      <MultiSelectSearchModal
        visible={multiSelectModal.visible}
        onClose={() => setMultiSelectModal((prev) => ({ ...prev, visible: false }))}
        title={multiSelectModal.title}
        data={multiSelectModal.data}
        selectedValues={multiSelectModal.selectedValues}
        onConfirm={multiSelectModal.onConfirm}
      />
    </View>
  )
}

const s = StyleSheet.create({
  stepWrap: {
    gap: Spacing.space3,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.infoSoftBg,
    borderWidth: 1,
    borderColor: Colors.infoBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  infoBannerTxt: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.infoText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  makesWrapper: {
    gap: 10,
  },
  modelsWrapper: {
    gap: 10,
  },
  addModelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
  },
  modelInput: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.slateHeading,
    paddingHorizontal: 12,
    height: '100%',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  modelAddBtn: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.slateBorder,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  pillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.infoSoftBg,
    borderWidth: 1,
    borderColor: Colors.infoBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    gap: 6,
  },
  pillItemTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.primary,
  },
  rowFields: {
    flexDirection: 'row',
    gap: Spacing.space3,
  },
  flex1: {
    flex: 1,
    gap: 6,
  },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.slateBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  selectorContent: {
    flex: 1,
    paddingEnd: 8,
  },
  selectorText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  placeholder: {
    color: Colors.textMuted,
    fontFamily: 'Almarai_400Regular',
  },
  selectorIconWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineErrorTxt: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.error,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: 2,
  },
})
