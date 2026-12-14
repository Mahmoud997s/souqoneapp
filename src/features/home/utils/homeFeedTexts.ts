import type { HomeFeedErrorKind } from '../api/homeFeed'
import type { HomeFeedSection } from '../api/homeFeedTypes'

/**
 * Every text the smart home shows in its states, in one table (plan G35).
 * Change wording here only, so the list, the footer and the tests agree.
 */
export const HOME_FEED_TEXTS = {
  /** G3: above the user's own new listing on their home (plan wording). */
  ownPublished: 'إعلانك اتنشر',
  sections: {
    all: 'الكل',
    cars: 'سيارات',
    buses: 'حافلات',
    equipment: 'معدات',
    parts: 'قطع غيار',
    services: 'خدمات',
    operators: 'مشغلين',
  } satisfies Record<HomeFeedSection, string>,

  error: {
    network: {
      title: 'لا يوجد اتصال بالإنترنت',
      subtitle: 'تأكد من اتصال هاتفك بالإنترنت ثم أعد المحاولة.',
    },
    server: {
      title: 'تعذر تحميل الإعلانات',
      subtitle: 'حدث خطأ من جهتنا. أعد المحاولة بعد قليل.',
    },
    rate_limited: {
      title: 'طلبات كثيرة في وقت قصير',
      subtitle: 'انتظر قليلاً ثم أعد المحاولة.',
    },
    disabled: {
      title: 'تعذر تحميل الإعلانات',
      subtitle: 'أعد المحاولة بعد قليل.',
    },
  } satisfies Record<HomeFeedErrorKind, { title: string; subtitle: string }>,
  retry: 'إعادة المحاولة',

  moreError: 'تعذر تحميل المزيد',

  offlineBar: 'لا يوجد اتصال. تعرض آخر الإعلانات المحمّلة.',
  slowNetwork: 'الاتصال بطيء، ما زلنا نحمّل الإعلانات…',

  empty: {
    all: { title: 'لا توجد إعلانات حالياً', subtitle: 'كن أول من ينشر إعلاناً في سوق ون.' },
    cars: { title: 'لا توجد سيارات حالياً', subtitle: 'أضف سيارتك وخلّها أول إعلان هنا.' },
    buses: { title: 'لا توجد حافلات حالياً', subtitle: 'أضف حافلتك وخلّها أول إعلان هنا.' },
    equipment: { title: 'لا توجد معدات حالياً', subtitle: 'أضف معداتك وخلّها أول إعلان هنا.' },
    parts: { title: 'لا توجد قطع غيار حالياً', subtitle: 'أضف قطعتك وخلّها أول إعلان هنا.' },
    services: { title: 'لا توجد خدمات حالياً', subtitle: 'أضف خدمتك وخلّها أول إعلان هنا.' },
    operators: { title: 'لا يوجد مشغلون حالياً', subtitle: 'سجّل كمشغل وخلّك أول واحد هنا.' },
  } satisfies Record<HomeFeedSection, { title: string; subtitle: string }>,
  addListing: 'أضف إعلان',

  end: 'وصلت لآخر الإعلانات',
  backToTop: 'العودة للأعلى',

  newAds: (count: number, capped: boolean) => (capped ? `+${count} إعلانات جديدة` : count === 1 ? 'إعلان جديد' : `${count} إعلانات جديدة`),

  guestLimit: 'سجّل دخولك لتكمل تصفح الإعلانات.',
  signIn: 'تسجيل الدخول',

  // The home's sliders (approved preview, Dec 12-13): a swipe hint in place of a "see all" link.
  swipeHint: 'اسحب لليسار ←',
  operatorsTitle: 'مشغلين معدات',
  operatorsOnline: (count: number) => `${count} متصلين الآن`,
} as const
