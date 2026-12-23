/** Every text of the home's place button and its sheet, in one table. */
export const HOME_LOCATION_TEXTS = {
  empty: 'حدد موقعك',
  locating: 'جارٍ تحديد موقعك',
  button: (place: string) => `الموقع: ${place}`,

  introTitle: 'اعرض الأقرب إليك',
  introBody:
    'نستخدم موقعك أثناء فتح التطبيق فقط، لترتيب الإعلانات والخدمات حسب الأقرب إليك. يمكنك تغييره في أي وقت من أعلى الصفحة الرئيسية.',
  useMyLocation: 'استخدم موقعي',
  pickMyself: 'اختر الولاية',
  later: 'ليس الآن',

  title: 'موقعك',
  close: 'إغلاق',
  orPick: 'أو اختر الولاية',
  loadError: 'تعذّر تحميل الولايات',
  retry: 'إعادة المحاولة',

  gps: 'موقعي الحالي',
  openSettings: 'فتح الإعدادات',

  changed: (place: string) => `تم تحديث الموقع إلى: ${place}`,
  refused: 'يمكنك اختيار ولايتك من أعلى الصفحة',
} as const
