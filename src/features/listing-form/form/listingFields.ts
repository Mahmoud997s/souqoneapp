/** The step of a section that asks where the ad is and how it is reached. */
export const placeSteps = (step: number) => ({
  governorateId: step,
  wilayaId: step,
  latitude: step,
  longitude: step,
  whatsappEnabled: step,
})

/** What every section says of a field it shares, when nothing more exact is known. */
export const LISTING_FALLBACKS = {
  dealType: 'يرجى اختيار نوع الإعلان',
  title: 'عنوان الإعلان غير صالح',
  description: 'وصف الإعلان غير صالح',
  price: 'السعر المدخل غير صالح',
  dailyPrice: 'الأجر اليومي غير صالح',
  monthlyPrice: 'الأجر الشهري غير صالح',
  governorateId: 'المحافظة المحددة غير صالحة',
  wilayaId: 'الولاية المحددة غير صالحة',
  latitude: 'إحداثيات الموقع غير صالحة',
  longitude: 'إحداثيات الموقع غير صالحة',
  whatsappEnabled: 'خيار الواتساب غير صالح',
}
