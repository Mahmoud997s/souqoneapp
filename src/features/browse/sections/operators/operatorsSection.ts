import { router } from 'expo-router'
import { COUNTED_OPERATORS, SECTION_NAMES } from '../../../../constants/sectionNames'
import { navigateToOperatorForm } from '../../../../navigation/navigateToOperatorForm'
import { priceRanges } from '../../model/ranges'
import type { BrowseSection, PriceScale } from '../../model/section'
import { OperatorsEnd } from './OperatorsEnd'
import { OperatorsLead } from './OperatorsLead'
import { useOperatorOptions } from './operatorsOptions'
import { OPERATOR_ORDERS, operatorsRequest, readOperatorsRoute } from './operatorsRequest'

const DAY_RATES: PriceScale = { ranges: priceRanges([25, 40, 60]), max: 150, step: 5 }

const ORDER_LABELS: Record<keyof typeof OPERATOR_ORDERS, string> = {
  experience: 'الأعلى خبرة',
  cheapest: 'الأقل سعراً',
  dearest: 'الأعلى سعراً',
}

export const OPERATORS: BrowseSection = {
  id: 'operators',
  headline: ['خبرة تعتمد عليها', 'لين باب مشروعك'],
  typing: ['تدوّر على مشغّل حفار متفرّغ؟', 'سوّاق شيول في نزوى', 'مشغّل رافعة بخبرة'],
  countWords: COUNTED_OPERATORS,
  emptyTitle: 'ما حصّلنا شي يطابق بحثك',
  whenEmpty: { title: 'ما شي مشغّلين في الدليل الحين', text: 'خلّك أول واحد يسجّل بطاقته.', add: 'سجّل كمشغّل' },
  hasPeople: true,
  circles: {
    options: [
      { key: 'role', value: 'OPERATOR', label: 'مشغلون', icon: 'account-hard-hat' },
      { key: 'role', value: 'DRIVER', label: 'سوّاق', icon: 'steering' },
      { key: 'role', value: 'TECHNICIAN', label: 'فنيون', icon: 'wrench' },
      { key: 'role', value: 'MAINTENANCE', label: 'صيانة', icon: 'hammer-wrench' },
    ],
    // The machines' page is most often open under this one: going back to it keeps its filters.
    link: {
      value: 'equipment',
      label: SECTION_NAMES.equipment,
      icon: 'excavator',
      open: () => router.dismissTo('/equipment/browse'),
    },
  },
  Lead: OperatorsLead,
  End: OperatorsEnd,
  pills: ['equipmentType', 'availableNow', 'governorate', 'experience', 'rate', 'negotiable', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'role' },
      { kind: 'pick', key: 'equipmentType', title: 'المعدة اللي يشغّلها' },
      { kind: 'chips', key: 'experience' },
      { kind: 'switch', key: 'availableNow' },
      { kind: 'switch', key: 'negotiable' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'rate' },
    ],
    more: [],
  },
  sorts: [
    { id: 'newest', label: 'الأحدث أولاً' },
    ...(['experience', 'cheapest', 'dearest'] as const).map((id) => ({ id, label: ORDER_LABELS[id] })),
  ],
  priceScale: () => DAY_RATES,
  useOptions: useOperatorOptions,
  readRoute: readOperatorsRoute,
  request: operatorsRequest,
  addListing: navigateToOperatorForm,
  banner: {
    title: 'مشغّل معدات؟',
    text: 'خلّ المقاولين يلقونك',
    action: 'سجّل كمشغّل',
    scene: require('../../../../../assets/images/browse/banner-operators.webp'),
    rise: require('../../../../../assets/images/browse/banner-operators-top.webp'),
  },
}
