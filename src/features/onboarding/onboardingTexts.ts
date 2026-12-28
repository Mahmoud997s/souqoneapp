import { SECTION_NAMES } from '../../constants/sectionNames'

/** The line under the logo on the start screen. */
export const APP_TAGLINE = 'منصة السيارات والمعدات الأولى في سلطنة عُمان'

export const ONBOARDING_HEADS = {
  sections: {
    title: 'سوق المركبات المتكامل في عُمان',
    subtitle: `${SECTION_NAMES.cars}، ${SECTION_NAMES.buses}، و${SECTION_NAMES.equipment} في مكان واحد`,
  },
  parts: {
    title: 'سوق قطع الغيار والإكسسوارات',
    subtitle: 'اطلب واعثر على قطع الغيار الأصلية والمستعملة بكل سهولة',
  },
  contact: {
    title: 'تواصل مباشر وصفقات موثوقة',
    subtitle: 'دردشة فورية ومفاوضات آمنة مع المشترين والتجار',
  },
} as const

export const ONBOARDING_ACTIONS = {
  guest: 'المتابعة كزائر',
  skip: 'تخطي',
  next: 'التالي',
  start: 'ابدأ الآن',
  haveAccount: 'لديك حساب بالفعل؟',
  signIn: 'تسجيل الدخول',
} as const

/** Made-up examples: a part someone asks for, and what sellers send back. */
export const PART_REQUEST_SAMPLE = {
  title: 'أقراص فرامل ومساعدين لاندكروزر',
  place: 'مسقط، السيب',
  repliesTitle: 'ردود وصلتك من البائعين',
  replies: [
    { id: 'shop', name: 'محل المعبيلة للقطع', text: 'متوفر عندي أصلي بـ 65 ر.ع', minutesAgo: 0, unread: 2 },
    { id: 'garage', name: 'ورشة السيب', text: 'عندي مستعمل نظيف بـ 30 ر.ع', minutesAgo: 5, unread: 1 },
  ],
} as const

/** Made-up example: a buyer and a seller agreeing to see a car. */
export const CONTACT_SAMPLE = {
  seller: 'معرض السيب',
  listing: { id: 'sample', title: 'تويوتا لاندكروزر GXR', price: 24900 },
  beforePhoto: [
    { isOwn: true, text: 'السلام عليكم، السيارة لسه متوفرة؟' },
    { isOwn: false, text: 'وعليكم السلام، نعم متوفرة' },
  ],
  afterPhoto: [
    { isOwn: true, text: 'ممكن أعاينها بكرة؟' },
    { isOwn: false, text: 'أكيد، أنا في السيب من العصر' },
  ],
  voiceLength: '0:12',
  inputHint: 'اكتب رسالتك…',
} as const
