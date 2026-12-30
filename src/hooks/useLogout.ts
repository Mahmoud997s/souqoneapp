import { router } from 'expo-router'
import { loginRoute } from '../navigation/listingRoutes'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'

/** The sign-out button: asks first, then signs out and opens the sign-in page. */
export function useLogout() {
  const logout = useAuthStore((state) => state.logout)

  return () => {
    toastService.confirm({
      title: 'تسجيل الخروج؟',
      message: 'هل أنت متأكد من تسجيل الخروج؟',
      intent: 'primary',
      confirmLabel: 'خروج',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        await logout()
        toastService.show({ kind: 'success', title: 'تم تسجيل الخروج' })
        router.replace(loginRoute())
      },
    })
  }
}
