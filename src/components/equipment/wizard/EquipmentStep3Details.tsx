import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { CardSystem } from '../../../constants/cardSystem'
import { WizardCard } from '../../ui/WizardCard'
import { WizardSelectField, formatWizardMultiSummary } from '../../ui/WizardSelectField'
import { AppInput } from '../../ui/AppInput'
import { GlassPickerButton } from '../../ui/GlassPickerButton'
import { YearSelect } from '../../ui/YearSelect'
import { EQUIPMENT_CONDITIONS, POPULAR_EQUIPMENT_FEATURES } from '../../../constants/equipment'
import {
  EQUIPMENT_MAKE_OTHER,
  EQUIPMENT_MAKE_SELECT_OPTIONS,
  KNOWN_EQUIPMENT_MAKE_KEYS,
} from '../../../constants/equipmentMakes'
import { EquipmentStep3Props } from '../../../types/equipmentForm.types'
import { formatRtlPlaceholder } from '../../../utils/wizardHelpers'

export function EquipmentStep3Details({
  formData,
  errors,
  customFeatureInput,
  onChangeCustomFeatureInput,
  onToggleFeature,
  onAddCustomFeature,
  onRemoveFeature,
  onUpdateField,
}: EquipmentStep3Props) {
  const isWanted = formData.dealType === 'WANTED'
  const [otherSelected, setOtherSelected] = useState(false)
  const trimmedMake = formData.make?.trim() ?? ''
  const isCustomMake = otherSelected || (trimmedMake.length > 0 && !KNOWN_EQUIPMENT_MAKE_KEYS.has(trimmedMake))
  const selectedMakeValue = isCustomMake ? EQUIPMENT_MAKE_OTHER : formData.make

  const handleSelectMake = useCallback(
    (val: string) => {
      if (val === EQUIPMENT_MAKE_OTHER) {
        setOtherSelected(true)
        if (KNOWN_EQUIPMENT_MAKE_KEYS.has(trimmedMake)) {
          onUpdateField('make', '')
        }
      } else {
        setOtherSelected(false)
        onUpdateField('make', val)
      }
    },
    [onUpdateField, trimmedMake],
  )

  return (
    <View style={s.stepWrap}>
      {/* ── 1. Primary Specifications Card ── */}
      <WizardCard
        title={isWanted ? 'المواصفات الأساسية والصنع' : 'المواصفات الأساسية والصنع *'}
        subtitle="أدخل الماركة وسنة الصنع لتصنيف المعدة بدقة"
      >
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <WizardSelectField
              glass
              testID="equipment-make-select"
              label={isWanted ? 'الماركة / الشركة' : 'الماركة / الشركة *'}
              value={selectedMakeValue}
              placeholder="اختر الماركة"
              options={EQUIPMENT_MAKE_SELECT_OPTIONS}
              onSelect={handleSelectMake}
              error={isCustomMake ? undefined : errors.make}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label={isWanted ? 'الموديل / الطراز' : 'الموديل / الطراز *'}
              placeholder="مثال: PC200-8 / WA900"
              value={formData.model}
              onChangeText={(val) => onUpdateField('model', val)}
              maxLength={50}
              error={errors.model}
            />
          </View>
        </View>

        {isCustomMake && (
          <AppInput
            glass
            testID="equipment-make-custom-input"
            label={isWanted ? 'اسم الماركة (أخرى)' : 'اسم الماركة (أخرى) *'}
            placeholder="اكتب اسم الماركة"
            value={formData.make}
            onChangeText={(val) => onUpdateField('make', val)}
            maxLength={50}
            error={errors.make}
          />
        )}

        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <YearSelect
              label={isWanted ? 'سنة الصنع' : 'سنة الصنع *'}
              value={formData.year}
              onChange={(val) => onUpdateField('year', val)}
              error={errors.year}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label="ساعات التشغيل (ساعة)"
              placeholder={formatRtlPlaceholder('مثال: 4500')}
              keyboardType="numeric"
              value={formData.hoursUsed}
              onChangeText={(val) => onUpdateField('hoursUsed', val)}
              error={errors.hoursUsed}
            />
          </View>
        </View>
      </WizardCard>

      {/* ── 2. Equipment Condition Card (Only for Sale & Rent) ── */}
      {!isWanted && (
        <WizardCard
          title="حالة المعدة الفنية *"
          subtitle="اختر التقييم الأقرب لحالة المعدة الحالية"
        >
          <WizardSelectField
            glass
            testID="equipment-condition-select"
            value={formData.condition}
            placeholder="اختر حالة المعدة"
            options={EQUIPMENT_CONDITIONS.map((cond) => ({
              value: cond.id,
              label: cond.label,
              testID: `equipment-condition-${cond.id}`,
            }))}
            onSelect={(val) => onUpdateField('condition', val)}
            error={errors.condition}
          />
        </WizardCard>
      )}

      {/* ── 3. Technical Performance Specs ── */}
      <WizardCard
        title="القدرة والمقاييس الفنية (اختياري)"
        subtitle="مواصفات إضافية تساعد المستأجر أو المشتري على الاختيار"
      >
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label="سعة الحفر / الحمولة"
              placeholder="مثال: 1.2 م³ أو 25 طن"
              value={formData.capacity}
              onChangeText={(val) => onUpdateField('capacity', val)}
              maxLength={50}
              error={errors.capacity}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label="القوة الحصانية / المحرك"
              placeholder={formatRtlPlaceholder('مثال: 160 HP')}
              value={formData.power}
              onChangeText={(val) => onUpdateField('power', val)}
              maxLength={50}
              error={errors.power}
            />
          </View>
        </View>

        <AppInput
          glass
          label="الوزن التشغيلي الإجمالي"
          placeholder={formatRtlPlaceholder('مثال: 21,500 كجم')}
          value={formData.weight}
          onChangeText={(val) => onUpdateField('weight', val)}
          maxLength={50}
          error={errors.weight}
        />
      </WizardCard>

      {/* ── 4. Equipment Features & Badges ── */}
      <WizardCard
        title="الميزات والمرفقات المتوفرة"
        subtitle="حدد الميزات الجاهزة في المعدة أو أضف ميزة خاصة"
      >
        <WizardSelectField
          glass
          testID="equipment-features-select"
          multiple
          values={formData.features}
          placeholder="اختر الميزات"
          formatMultiSummary={(count) =>
            formatWizardMultiSummary(count, 'ميزة واحدة محددة', 'ميزتان محددتان', 'مميزات محددة')
          }
          options={POPULAR_EQUIPMENT_FEATURES.map((feat) => ({
            value: feat,
            label: feat,
            testID: `equipment-feature-${feat}`,
          }))}
          onToggle={onToggleFeature}
        />

        {/* Custom Feature Add Input */}
        <View style={s.addCustomRow}>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              placeholder="أو اكتب ميزة إضافية (مثال: جاك همر، بوم طويل)"
              value={customFeatureInput}
              onChangeText={onChangeCustomFeatureInput}
              maxLength={50}
            />
          </View>
          <GlassPickerButton
            style={s.addBtn}
            onPress={onAddCustomFeature}
            disabled={!customFeatureInput.trim()}
          >
            <Ionicons
              name="add"
              size={22}
              color={customFeatureInput.trim() ? Colors.primary : Colors.border}
            />
          </GlassPickerButton>
        </View>

        {/* Selected Features Tags */}
        {formData.features.length > 0 && (
          <View style={s.tagsSection}>
            <Text style={s.tagsHeading}>الميزات المحددة ({formData.features.length}):</Text>
            <View style={s.tagsList}>
              {formData.features.map((feat) => (
                <View key={feat} style={s.featureTag}>
                  <Text style={s.featureTagTxt}>{feat}</Text>
                  <TouchableOpacity
                    onPress={() => onRemoveFeature(feat)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={16} color={Colors.infoText} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}
      </WizardCard>
    </View>
  )
}

const s = StyleSheet.create({
  stepWrap: {
    gap: 12,
  },
  inlineErrorTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.error,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: -4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  addCustomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  addBtn: {
    width: 46,
    height: 46,
    minHeight: 0,
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  tagsSection: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.slateSubtleBg,
    gap: 6,
  },
  tagsHeading: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.slateSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  tagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  featureTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.infoSoftBg,
    borderWidth: 1,
    borderColor: Colors.infoBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: CardSystem.radius.inner,
  },
  featureTagTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.infoText,
  },
})
