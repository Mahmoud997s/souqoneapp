import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/colors';
import { Spacing } from '../../../constants/spacing';
import { Radius } from '../../../constants/radius';
import { Typography } from '../../../../constants/typography';

export function TransportHowItWorks() {
  return (
    <View style={s.container}>
      <View style={[s.sectionHeader, { marginBottom: Spacing.space4 }]}>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[s.sectionTitleHeader, { textAlign: 'center' }]}>كيف تستخدم سوق ون للنقل؟</Text>
          <Text style={[s.sectionSubHeader, { textAlign: 'center' }]}>3 خطوات بسيطة لنقل حمولتك بأمان وسرعة</Text>
        </View>
      </View>

      <View style={s.stepsContainer}>
        <View style={s.stepItem}>
          <View style={s.stepIconBox}>
            <Ionicons name="cube-outline" size={24} color={Colors.primary} />
            <View style={s.stepNumberBadge}><Text style={s.stepNumberTxt}>1</Text></View>
          </View>
          <View style={s.stepTextContent}>
            <Text style={s.stepTitle}>حدد حمولتك ومسارك</Text>
            <Text style={s.stepDesc}>اختر نقطة التحميل والوجهة وتفاصيل الشحنة لنشر طلبك في ثوانٍ.</Text>
          </View>
        </View>

        <View style={s.stepItem}>
          <View style={s.stepIconBox}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.primary} />
            <View style={s.stepNumberBadge}><Text style={s.stepNumberTxt}>2</Text></View>
          </View>
          <View style={s.stepTextContent}>
            <Text style={s.stepTitle}>استقبل وقارن العروض</Text>
            <Text style={s.stepDesc}>احصل على عروض أسعار تنافسية من ناقلين موثوقين ومصنفين بسلطنة عُمان.</Text>
          </View>
        </View>

        <View style={s.stepItem}>
          <View style={s.stepIconBox}>
            <Ionicons name="navigate-outline" size={24} color={Colors.primary} />
            <View style={s.stepNumberBadge}><Text style={s.stepNumberTxt}>3</Text></View>
          </View>
          <View style={s.stepTextContent}>
            <Text style={s.stepTitle}>تواصل وتابع شحنتك</Text>
            <Text style={s.stepDesc}>اتفق مع الناقل الأنسب وتابع وصول حمولتك بأمان وسلاسة حتى نقطة التسليم.</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleHeader: {
    ...Typography.lead.heavy,
    color: Colors.text,
    paddingTop: 4,
    writingDirection: 'rtl',
  },
  sectionSubHeader: {
    ...Typography.label.regular,
    color: Colors.textMuted,
    paddingTop: 2,
    writingDirection: 'rtl',
  },
  stepsContainer: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.space4,
    gap: Spacing.space4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
  },
  stepIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.paleMint,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  stepNumberBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: Colors.primary,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  stepNumberTxt: {
    ...Typography.micro.heavy,
    color: Colors.white,
    paddingTop: 1.5,
  },
  stepTextContent: {
    flex: 1,
  },
  stepTitle: {
    ...Typography.body.heavy,
    color: Colors.text,
    textAlign: 'left',
    paddingTop: 2,
    marginBottom: 2,
    writingDirection: 'rtl',
  },
  stepDesc: {
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
});

