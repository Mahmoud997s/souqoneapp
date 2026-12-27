import React, { useMemo } from 'react'
import { View, Text, StyleSheet, Switch } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { WizardCard } from '../../ui/WizardCard'
import { WizardSelectField } from '../../ui/WizardSelectField'
import { BusWizardData } from '../../../store/busWizardStore'
import { BUS_DEAL_TYPES, BUS_TYPE_LABELS } from '../../../constants/buses'
import { BUS_CONTRACT_LABELS, DEAL_TYPE_LOCKED_HINT } from '../../../constants/options/dealType'
import { Typography } from '../../../constants/typography'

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
    label: BUS_TYPE_LABELS.MINI_BUS,
    icon: 'van-passenger',
    desc: 'تصل إلى 15 راكب',
  },
  {
    id: 'MEDIUM_BUS',
    label: BUS_TYPE_LABELS.MEDIUM_BUS,
    icon: 'bus',
    desc: 'من 16 إلى 34 راكب',
  },
  {
    id: 'LARGE_BUS',
    label: BUS_TYPE_LABELS.LARGE_BUS,
    icon: 'bus-double-decker',
    desc: '35 راكب فأكثر',
  },
  {
    id: 'COASTER',
    label: BUS_TYPE_LABELS.COASTER,
    icon: 'bus-side',
    desc: 'نقل خفيف ورحلات',
  },
  {
    id: 'SCHOOL_BUS',
    label: BUS_TYPE_LABELS.SCHOOL_BUS,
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
          <Text style={s.introTitle}>سوق الباصات</Text>
          <Text style={s.introSub}>حدد نوع الإعلان وفئة الباص لتخصيص الخيارات اللاحقة</Text>
        </View>
      </View>

      {/* 1. Deal Type */}
      <WizardCard
        title="نوع الإعلان *"
        subtitle={data.isDealTypeLocked ? DEAL_TYPE_LOCKED_HINT : 'حدد الغرض من الإعلان'}
      >
        <WizardSelectField
          glass
          testID="bus-listing-type-select"
          value={data.dealType}
          placeholder="اختر نوع الإعلان"
          options={dealTypeOptions}
          disabled={data.isDealTypeLocked}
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
              <Text style={s.introSub}>بيع باص عليه عقد تشغيل ساري</Text>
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
      <WizardCard title="فئة الباص *" subtitle="اختر السعة والحجم المناسب للباص">
        <WizardSelectField
          glass
          testID="bus-type-select"
          value={data.busType}
          placeholder="اختر فئة الباص"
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
    ...Typography.label.heavy,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  introSub: {
    ...Typography.tiny.regular,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: 1,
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
})
