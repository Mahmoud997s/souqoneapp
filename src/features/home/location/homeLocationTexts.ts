/** Every text of the home's place sheet (prototype "locSheet", approved Dec 12), in one table. */
export const HOME_LOCATION_TEXTS = {
  introTitle: 'اعرض الأقرب ليك',
  introBody:
    'سوق ون بيستخدم موقعك وانت فاتح التطبيق بس، عشان يرتب الإعلانات والخدمات حسب الأقرب ليك. تقدر تغيّره في أي وقت من فوق، تحت اسم سوق ون.',
  useMyLocation: 'استخدم موقعي',
  pickMyself: 'اختار الولاية بنفسي',
  later: 'مش دلوقتي',
  chooserTitle: 'موقعك',
  chooserBody: 'الإعلانات والخدمات بتترتب حسب الأقرب للمكان ده. اختيارك هنا للهوم بس، ومش بيغيّر بروفايلك.',
  useCurrent: 'استخدم موقعي الحالي',
  permissionOff: 'الإذن مقفول',
  inUse: 'مستخدم دلوقتي',
  orPick: 'أو اختار الولاية',
  close: 'إغلاق',
  pillLabel: (place: string) => `موقعك: ${place}، اضغط للتغيير`,
  loadError: 'تعذر تحميل الولايات',
  retry: 'إعادة المحاولة',
  rankedNear: (place: string) => `رتبنا الإعلانات حسب الأقرب ليك في ${place}`,
  deniedHint: 'تمام، تقدر تختار ولايتك من فوق، تحت اسم سوق ون',
} as const
