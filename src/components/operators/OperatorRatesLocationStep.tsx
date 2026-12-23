import React from 'react'
import { View, Text, StyleSheet, Switch } from 'react-native'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { AppInput } from '../ui/AppInput'
import { GovernorateWilayaSelect } from '../ui/GovernorateWilayaSelect'
import { OperatorWizardFormData } from '../../store/operatorWizardStore'
import { WizardCard } from '../ui/WizardCard'
import { formatRtlPlaceholder } from '../../utils/wizardHelpers'
import { WhatsappToggle } from '../ui/WhatsappToggle'

export interface OperatorRatesLocationStepProps {
  formData: OperatorWizardFormData
  errors: Record<string, string>
  onUpdateField: <K extends keyof OperatorWizardFormData>(field: K, value: OperatorWizardFormData[K]) => void
  onLocationChange: (govId: number, wilId: number | undefined, govNameAr?: string, wilNameAr?: string) => void
  onClearFieldError?: (field: string) => void
}

export function OperatorRatesLocationStep({
  formData,
  errors,
  onUpdateField,
  onLocationChange,
}: OperatorRatesLocationStepProps) {
  return (
    <View style={s.stepWrap}>
      {/* Expected Rates Card */}
      <WizardCard
        title="الأجر المتوقع ونظام التعاقد *"
        subtitle="حدد الأجر الاسترشادي اليومي أو بالساعة (أحدهما على الأقل مطلوب)"
      >

        <View style={s.ratesRow}>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label="الأجر اليومي (ر.ع)"
              placeholder={formatRtlPlaceholder('مثال: 30')}
              keyboardType="numeric"
              value={formData.dailyRate}
              onChangeText={(val) => onUpdateField('dailyRate', val)}
              error={errors.dailyRate}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              glass
              label="الأجر بالساعة (ر.ع)"
              placeholder={formatRtlPlaceholder('مثال: 5')}
              keyboardType="numeric"
              value={formData.hourlyRate}
              onChangeText={(val) => onUpdateField('hourlyRate', val)}
              error={errors.hourlyRate}
            />
          </View>
        </View>

        <View style={s.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.switchTitle}>السعر قابل للتفاوض</Text>
            <Text style={s.switchSub}>إظهار علامة "قابل للتفاوض" في بطاقتك</Text>
          </View>
          <Switch
            value={formData.isPriceNegotiable}
            onValueChange={(val) => onUpdateField('isPriceNegotiable', val)}
            trackColor={{ false: Colors.slateBorder, true: Colors.primary }}
          />
        </View>
      </WizardCard>

      {/* Location Picker */}
      <WizardCard title="الموقع ونطاق العمل *">
        <GovernorateWilayaSelect
          governorateId={formData.governorateId}
          wilayaId={formData.wilayaId}
          onLocationChange={onLocationChange}
          govError={errors.governorateId}
          cityError={errors.city}
        />
      </WizardCard>

      {/* WhatsApp Toggle */}
      <WhatsappToggle
        value={formData.whatsappEnabled === true}
        onValueChange={(val) => onUpdateField('whatsappEnabled', val)}
      />
    </View>
  )
}

const s = StyleSheet.create({
  stepWrap: {
    gap: Spacing.space3,
  },
  ratesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.space2,
    borderTopWidth: 1,
    borderTopColor: Colors.slateSubtleBg,
  },
  switchTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  switchSub: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: 1,
  },
})
