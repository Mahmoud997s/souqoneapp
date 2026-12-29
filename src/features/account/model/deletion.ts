import type { ComponentProps } from 'react'
import type { Ionicons } from '@expo/vector-icons'
import axios from 'axios'

const PHRASES = ['حذف حسابي', 'DELETE']
const FALLBACK = 'تعذر إتمام طلب حذف الحساب. يرجى المحاولة مرة أخرى.'

const BY_STATUS: Readonly<Record<number, string>> = {
  401: 'بيانات التحقق غير صحيحة. يرجى التأكد من كلمة المرور أو رمز التحقق.',
  403: 'لا يمكن حذف الحساب نظراً لحالة الحساب الحالية.',
  409: 'لديك عمليات دفع قيد المعالجة، لا يمكن حذف الحساب الآن.',
  429: 'تم تجاوز عدد المحاولات المسموح بها. يرجى المحاولة لاحقاً.',
}

export function isConfirmationPhrase(text: string): boolean {
  return PHRASES.includes(text.trim())
}

/** What to say when the server refuses to delete the account. */
export function deletionErrorMessage(err: unknown): string {
  const response = axios.isAxiosError<{ code?: string; message?: unknown }>(err) ? err.response : undefined
  const status = response?.status
  const code = response?.data?.code
  const message = response?.data?.message

  if (status === 401 && code === 'APPLE_REAUTH_REQUIRED') {
    return 'يرجى إعادة المصادقة باستخدام Apple لمتابعة حذف الحساب.'
  }
  if (status === 503 && (code === 'APPLE_REVOCATION_UNAVAILABLE' || code === 'APPLE_SERVICE_ERROR')) {
    return 'تعذر إتمام الحذف الآن، حاول لاحقاً'
  }
  const said = Array.isArray(message) ? message[0] : message
  if (typeof said === 'string') return said
  return (status && BY_STATUS[status]) || FALLBACK
}

export interface Consequence {
  icon: ComponentProps<typeof Ionicons>['name']
  text: string
}

/** What happens as soon as the request is sent. */
export const ON_REQUEST: readonly Consequence[] = [
  {
    icon: 'eye-off-outline',
    text: 'عند تأكيد الطلب يتم إخفاء إعلاناتك وملفاتك الشخصية فوراً، وتسجيل خروجك من كل الأجهزة، وإيقاف التجديد التلقائي لاشتراكك.',
  },
  {
    icon: 'time-outline',
    text: 'لديك 5 أيام لإلغاء الطلب: سجّل الدخول ثم افتح الإعدادات ثم «حذف الحساب» واضغط «إلغاء طلب الحذف».',
  },
]

/** What happens once the days to cancel are over. */
export const AFTER_DEADLINE: readonly Consequence[] = [
  {
    icon: 'person-remove-outline',
    text: 'بعد انتهاء المهلة تُحذف بياناتك الشخصية (الاسم والإيميل ورقم الهاتف والصور وبيانات التواصل والموقع) ولا يمكن استرجاعها.',
  },
  { icon: 'chatbubbles-outline', text: 'الرسائل التي أرسلتها تبقى ظاهرة للطرف الآخر باسم «مستخدم محذوف».' },
  {
    icon: 'card-outline',
    text: 'لن يتم استرداد قيمة أي اشتراك أو خدمة مدفوعة، وتُحفظ سجلات الدفع وفق المتطلبات المحاسبية والقانونية في سلطنة عُمان.',
  },
]
