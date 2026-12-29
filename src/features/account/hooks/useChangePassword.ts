import { useState } from 'react'
import { router } from 'expo-router'
import { usersApi } from '../../../api/users'
import { toastService } from '../../../store/toastStore'
import {
  hasChangePasswordErrors,
  mapChangePasswordBackendErrors,
  validateChangePasswordInput,
  type ChangePasswordFieldErrors,
} from '../../../utils/changePasswordErrors'
import { storeRotatedTokens } from '../../../utils/storeRotatedTokens'

type Field = keyof ChangePasswordFieldErrors

const EMPTY: Record<Field, string> = { currentPassword: '', newPassword: '', confirmPassword: '' }

export function useChangePassword() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<ChangePasswordFieldErrors>({})
  const [loading, setLoading] = useState(false)

  const change = (field: Field) => (text: string) => {
    setValues((now) => ({ ...now, [field]: text }))
    if (errors[field]) setErrors((now) => ({ ...now, [field]: undefined }))
  }

  const submit = async () => {
    if (loading) return
    const found = validateChangePasswordInput(values)
    setErrors(found)
    if (hasChangePasswordErrors(found)) return

    setLoading(true)
    try {
      const res = await usersApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      await storeRotatedTokens(res?.data)
      toastService.show({ kind: 'success', title: 'تم تغيير كلمة المرور' })
      router.back()
    } catch (err: unknown) {
      const { fieldErrors, generalMessage } = mapChangePasswordBackendErrors(err)
      setErrors(fieldErrors)
      if (generalMessage) toastService.show({ kind: 'error', title: generalMessage })
    } finally {
      setLoading(false)
    }
  }

  return { values, errors, loading, change, submit }
}
