import type { HomeFeedErrorKind } from '../api/homeFeed'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'

/**
 * Every text the home shows in its parts and states, in one table.
 * Change wording here only, so the page and the tests agree.
 */
export const HOME_FEED_TEXTS = {
  seeAll: 'عرض الكل',
  modules: {
    quickPicks: 'اختيارات سريعة',
    nearbyServices: 'قريب منك',
    brands: 'ماركات السيارات',
    operators: 'مشغلين معدات',
  },
  operatorsOnline: (count: number) => (count === 1 ? '1 متصل الآن' : `${count} متصلين الآن`),
  feed: 'إعلانات لك',

  ownPublished: 'إعلانك اتنشر بنجاح!',
  ownOpen: 'عرض',

  loading: 'جارٍ التحميل',
  slow: { title: 'الاتصال بطيء…', text: 'ما زلنا نحمّل الإعلانات.' },

  error: {
    network: {
      title: 'لا يوجد اتصال بالإنترنت',
      text: 'تأكد من تشغيل الواي فاي أو بيانات الهاتف، ثم أعد المحاولة لعرض الإعلانات.',
    },
    server: {
      title: 'تعذّر تحميل الإعلانات',
      text: 'المشكلة من عندنا وليست من جهازك. حاول مرة أخرى بعد لحظات.',
    },
    rate_limited: {
      title: 'طلبات كثيرة في وقت قصير',
      text: 'انتظر لحظات، ثم أعد المحاولة لعرض الإعلانات.',
    },
  } satisfies Record<HomeFeedErrorKind, { title: string; text: string }>,
  retry: 'إعادة المحاولة',
  support: 'الدعم الفني',

  offlineBar: 'لا يوجد اتصال. تعرض آخر الإعلانات المحمّلة.',
  refreshed: 'تم تحديث الإعلانات',
  refreshOffline: 'لا يوجد اتصال',
  refreshFailed: 'تعذّر تحديث الإعلانات',

  empty: {
    /** `section` is the section's name, or none for all of them. */
    title: (section?: string) => (section ? `لا توجد إعلانات في قسم ${section} الآن` : 'لا توجد إعلانات الآن'),
    text: 'كن أول من يضيف إعلانًا هنا.',
  },
  addListing: 'أضف إعلان',

  loadingMore: 'جارٍ تحميل المزيد...',
  moreError: { title: 'تعذّر تحميل المزيد', text: 'الإعلانات السابقة ما زالت معروضة.' },
  end: { title: 'وصلت لآخر الإعلانات', text: 'شاهدت كل الإعلانات المتاحة الآن.' },
  backToTop: 'العودة للأعلى',
  guestLimit: { title: 'سجّل دخولك لتكمل تصفح الإعلانات', text: 'ادخل إلى حسابك لتشاهد المزيد.' },
  signIn: 'تسجيل الدخول',

  newAds: (count: number, capped: boolean) => `${capped ? '+' : ''}${countAr(count, COUNT_WORDS.newAd)}`,
} as const
