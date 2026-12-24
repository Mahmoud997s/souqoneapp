/** The words of a detail page that could not be shown, shared by the pages and the edit screens. */
export const DETAIL_STATE_TEXTS = {
  offline: { title: 'لا يوجد اتصال بالإنترنت', text: 'يرجى التأكد من اتصال هاتفك بالإنترنت ثم إعادة المحاولة.' },
  timeout: { title: 'انتهت مهلة الاتصال', text: 'استغرق الخادم وقتاً أطول من المعتاد للاستجابة. يرجى إعادة المحاولة.' },
  serverError: { title: 'خطأ في الخادم', text: 'حدث خطأ غير متوقع في استجابة الخادم. نعمل على حل المشكلة، يرجى المحاولة مرة أخرى.' },
  error: { title: 'تعذر تحميل الإعلان', text: 'حدث خطأ غير متوقع أثناء جلب بيانات الإعلان. يرجى المحاولة مرة أخرى.' },
} as const
