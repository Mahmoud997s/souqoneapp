import React, { useMemo } from 'react'
import { View, Text, StyleSheet, Platform, Switch } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { WizardCard } from '../../ui/WizardCard'
import { WizardSelectField } from '../../ui/WizardSelectField'
import { BusWizardData } from '../../../store/busWizardStore'
import { BUS_DEAL_TYPES } from '../../../constants/buses'
import { BUS_CONTRACT_LABELS } from '../../../constants/options/dealType'
import { createShadow } from '../../../constants/shadows'

export interface BusStep1Props {
  data: BusWizardData
  errors: Record<string, string>
  onUpdateField: <K extends keyof BusWizardData>(field: K, value: BusWizardData[K]) => void
}

export interface BusTypeOption {
  id: 'MINI_BUS' | 'MEDIUM_BUS' | 'LARGE_BUS' | 'COASTER' | 'SCHOOL_BUS'
  label: string
  icon: keyof typeof MaterialCommunityIcons.glyphMap
  desc: string
}

export const BUS_TYPE_OPTIONS: BusTypeOption[] = [
  {
    id: 'MINI_BUS',
    label: 'ميني باص',
    icon: 'van-passenger',
    desc: 'تصل إلى 15 راكب',
  },
  {
    id: 'MEDIUM_BUS',
    label: 'حافلة متوسطة',
    icon: 'bus',
    desc: 'من 16 إلى 34 راكب',
  },
  {
    id: 'LARGE_BUS',
    label: 'حافلة كبيرة',
    icon: 'bus-double-decker',
    desc: '35 راكب فأكثر',
  },
  {
    id: 'COASTER',
    label: 'كوستر',
    icon: 'bus-side',
    desc: 'نقل خفيف ورحلات',
  },
  {
    id: 'SCHOOL_BUS',
    label: 'حافلة مدرسية',
    icon: 'bus-school',
    desc: 'مطابقة لمواصفات المدارس',
  },
]

export function BusStep1TypeCategory({ data, errors, onUpdateField }: BusStep1Props) {
  const dealTypeOptions = useMemo(
    () =>
      BUS_DEAL_TYPES.map((lt) => ({
        value: lt.id,
        label: lt.label,
        testID: `listing-type-${lt.id}`,
      })),
    []
  )

  const busTypeOptions = useMemo(
    () =>
      BUS_TYPE_OPTIONS.map((cat) => ({
        value: cat.id,
        label: cat.label,
        testID: `bus-type-${cat.id}`,
      })),
    []
  )

  return (
    <View style={s.stepWrap}>
      {/* Intro banner */}
      <View style={s.introCard}>
        <View style={s.introIconWrap}>
          <Ionicons name="bus" size={16} color={Colors.infoPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.introTitle}>سوق الحافلات</Text>
          <Text style={s.introSub}>حدد نوع الإعلان وفئة الحافلة لتخصيص الخيارات اللاحقة</Text>
        </View>
      </View>

      {/* 1. Deal Type */}
      <WizardCard title="نوع الإعلان *" subtitle="حدد الغرض من الإعلان">
        <WizardSelectField
          glass
          testID="bus-listing-type-select"
          value={data.dealType}
          placeholder="اختر نوع الإعلان"
          options={dealTypeOptions}
          error={errors.dealType}
          errorTestID="error-bus-listing-type"
          onSelect={(val) => {
            onUpdateField('dealType', val)
            if (val !== 'SALE' && data.hasContract) {
              onUpdateField('hasContract', false)
            }
          }}
        />
        {data.dealType === 'SALE' ? (
          <View style={s.contractSwitchRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.introTitle}>{BUS_CONTRACT_LABELS.WITH_CONTRACT}</Text>
              <Text style={s.introSub}>بيع حافلة سارية بعقد تشغيل</Text>
            </View>
            <Switch
              value={Boolean(data.hasContract)}
              onValueChange={(val) => onUpdateField('hasContract', val)}
              trackColor={{ false: Colors.slateBorder, true: Colors.primary }}
              testID="bus-has-contract-switch"
            />
          </View>
        ) : null}
      </WizardCard>

      {/* 2. Bus Type (Category) */}
      <WizardCard title="فئة الحافلة *" subtitle="اختر السعة والحجم المناسب للحافلة">
        <WizardSelectField
          glass
          testID="bus-type-select"
          value={data.busType}
          placeholder="اختر فئة الحافلة"
          options={busTypeOptions}
          error={errors.busType}
          errorTestID="error-bus-type"
          onSelect={(val) => onUpdateField('busType', val)}
        />
      </WizardCard>
    </View>
  )
}

const s = StyleSheet.create({
  stepWrap: {
    gap: Spacing.space3,
  },
  introCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.space2,
  },
  introIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  introSub: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: 1,
  },
  inlineErrorTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.error,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: -4,
    marginBottom: 8,
  },
  contractSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
    marginTop: Spacing.space3,
    paddingTop: Spacing.space3,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dealTypesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    backgroundColor: Colors.whiteAlpha45,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
    position: 'relative',
    ...createShadow({ color: Colors.slateMuted, offsetY: 4, opacity: 0.12, radius: 8, elevation: 2, tintAndroid: true, fillOpacity: 0.45 }),
    minHeight: 110,
  },
  typeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.whiteAlpha95,
  },
  typeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.skyLightBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  typeIconWrapActive: {
    backgroundColor: Colors.primary,
  },
  typeTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    color: Colors.slateHeading,
    textAlign: 'center',
    lineHeight: 18,
    paddingTop: Platform.OS === 'android' ? 2 : 0,
    writingDirection: 'rtl',
  },
  typeTitleActive: {
    color: Colors.primary,
  },
  typeDesc: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 9.5,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
    marginTop: 2,
    paddingHorizontal: 2,
    writingDirection: 'rtl',
  },
  typeDescActive: {
    color: Colors.text2,
  },
  typeCheckIcon: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridCard: {
    width: '31.3%',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    position: 'relative',
  },
  gridCardActive: {
    backgroundColor: Colors.infoSoftBg,
    borderColor: Colors.primary,
  },
  gridIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.infoSoftBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  gridIconWrapActive: {
    backgroundColor: Colors.primary,
  },
  gridCardTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    color: Colors.slateBody,
    textAlign: 'center',
    lineHeight: 16,
    writingDirection: 'rtl',
  },
  gridCardTxtActive: {
    color: Colors.primary,
  },
  gridCardSub: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 9,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 13,
    marginTop: 2,
    writingDirection: 'rtl',
  },
  gridCardSubActive: {
    color: Colors.text2,
  },
  gridCheckIcon: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
})
