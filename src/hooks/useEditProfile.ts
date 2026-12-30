import axios from 'axios'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { uploadsApi } from '../api/uploads'
import { queryClient } from '../api/queryClient'
import { toastService } from '../store/toastStore'
import { buildUploadFilePayload } from '../utils/fileUploadHelper'
import { appendFilePart } from '../utils/upload/appendFilePart'
import { prepareImageForUpload } from '../utils/imageUpload'
import {
  validateProfileForm,
  buildProfilePatch,
  hasProfileUnsavedChanges,
  shouldBlockForFailedAvatarUpload,
  mapProfileBackendErrors,
} from '../utils/profileValidation'
import { normalizeOmaniPhoneDigits } from '../utils/authValidation'
import { invalidateProfileQueries } from '../utils/profileQueryInvalidation'
import { requestPermission, type PermissionAdapter } from '../utils/requestPermission'
import { showErrorDialog } from '../utils/showErrorDialog'
import { getApiErrorCode } from '../utils/apiError'
import { getMutationErrorMessage } from '../utils/listing-detail/getDetailErrorKind'
import { getPublishRateLimitErrorMessage } from '../utils/publishRateLimitError'
import { resolveUploadUrl } from '../utils/uploadUrl'
import { useDiscardChangesGuard } from './useDiscardChangesGuard'
import { keepingPresses } from '../utils/switchPresses'

const profileMediaAdapter: PermissionAdapter = {
  kind: 'mediaLibrary',
  titleAr: 'إذن الوصول مطلوب',
  deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من اختيار صورة للملف الشخصي',
  blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من اختيار صورة للملف الشخصي',
  request: async () => {
    return await ImagePicker.requestMediaLibraryPermissionsAsync()
  },
}

const profileCameraAdapter: PermissionAdapter = {
  kind: 'camera',
  titleAr: 'صلاحية مطلوبة',
  deniedMessageAr: 'يرجى منح إذن الوصول إلى الكاميرا من إعدادات الجهاز لالتقاط صورة للملف الشخصي',
  blockedMessageAr: 'يرجى تفعيل صلاحية الكاميرا من إعدادات الهاتف لتتمكن من التقاط صورة للملف الشخصي',
  request: async () => {
    return await ImagePicker.requestCameraPermissionsAsync()
  },
}

export type ProfileTextField = 'displayName' | 'phone' | 'bio'

/** What the user has changed here. A fresh copy of the account leaves those as they are. */
type TouchedField = ProfileTextField | 'place'

export function useEditProfile() {
  const { user } = useAuthStore()

  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [phone, setPhone] = useState(normalizeOmaniPhoneDigits(user?.phone))
  const [bio, setBio] = useState(user?.bio || '')
  const [errors, setErrors] = useState<{ displayName?: string; phone?: string; bio?: string; wilaya?: string }>({})

  // Set once the server asks for the password before changing a verified phone
  const [passwordPrompt, setPasswordPrompt] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')

  // Location IDs & Display Names
  const [governorateId, setGovernorateId] = useState<number | null>(user?.governorateId || null)
  const [governorateName, setGovernorateName] = useState(user?.governorateRef?.nameAr || user?.governorate || '')
  const [wilayaId, setWilayaId] = useState<number | null>(user?.wilayaId || null)
  const [wilayaName, setWilayaName] = useState(user?.wilayaRef?.nameAr || user?.city || '')

  // Avatar Management:
  // avatarAction: 'unchanged' | 'deleted' | 'uploaded'
  const [avatarAction, setAvatarAction] = useState<'unchanged' | 'deleted' | 'uploaded'>('unchanged')
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAvatarSheet, setShowAvatarSheet] = useState(false)

  const touched = useRef(new Set<TouchedField>())

  // The account can be read again while the form is open: only untouched fields follow it.
  useEffect(() => {
    if (!user) return
    const keep = touched.current
    if (!keep.has('displayName')) setDisplayName(user.displayName || '')
    if (!keep.has('phone')) setPhone(normalizeOmaniPhoneDigits(user.phone))
    if (!keep.has('bio')) setBio(user.bio || '')
    if (!keep.has('place')) {
      setGovernorateId(user.governorateId || null)
      setWilayaId(user.wilayaId || null)
      setGovernorateName(user.governorateRef?.nameAr || user.governorate || '')
      setWilayaName(user.wilayaRef?.nameAr || user.city || '')
    }
  }, [user])

  /** One function for the form's life, so that a field is drawn again only when its own words change. */
  const change = useCallback((field: ProfileTextField, value: string) => {
    touched.current.add(field)
    if (field === 'displayName') setDisplayName(value)
    else if (field === 'phone') setPhone(value)
    else setBio(value)
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }, [])

  /** A new governorate arrives with no wilaya (0) until one is chosen. */
  const changePlace = useCallback((govId: number, wilId: number, govName: string, wilName: string) => {
    touched.current.add('place')
    setGovernorateId(govId || null)
    setWilayaId(wilId || null)
    setGovernorateName(govName)
    setWilayaName(wilName)
    setErrors((prev) => (prev.wilaya ? { ...prev, wilaya: undefined } : prev))
  }, [])

  const isPasswordNeeded =
    passwordPrompt !== null && normalizeOmaniPhoneDigits(phone) !== normalizeOmaniPhoneDigits(user?.phone)

  // Active avatar display URL
  const displayAvatar = useMemo(() => {
    if (avatarAction === 'deleted') {
      return null
    }
    if (avatarAction === 'uploaded' && localAvatarUri) {
      return localAvatarUri
    }
    return resolveUploadUrl(user?.avatarUrl || user?.avatar)
  }, [avatarAction, localAvatarUri, user?.avatarUrl, user?.avatar])

  // Image Picker Logic (Gallery & Camera via S4 requestPermission)
  const pickFromGallery = async () => {
    try {
      const perm = await requestPermission(profileMediaAdapter)
      if (!perm.granted) {
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      })

      if (!result.canceled && result.assets?.[0]?.uri) {
        setAvatarAction('uploaded')
        setLocalAvatarUri(result.assets[0].uri)
      }
    } catch (err: unknown) {
      showErrorDialog(err, 'حدث خطأ أثناء فتح المعرض')
    } finally {
      setShowAvatarSheet(false)
    }
  }

  const pickFromCamera = async () => {
    try {
      const perm = await requestPermission(profileCameraAdapter)
      if (!perm.granted) {
        return
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      })

      if (!result.canceled && result.assets?.[0]?.uri) {
        setAvatarAction('uploaded')
        setLocalAvatarUri(result.assets[0].uri)
      }
    } catch (err: unknown) {
      showErrorDialog(err, 'حدث خطأ أثناء فتح الكاميرا')
    } finally {
      setShowAvatarSheet(false)
    }
  }

  const handleDeleteAvatar = () => {
    setAvatarAction('deleted')
    setLocalAvatarUri(null)
    setShowAvatarSheet(false)
  }

  const handlePickImage = useCallback(() => setShowAvatarSheet(true), [])

  // Check for unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    return hasProfileUnsavedChanges(user, {
      displayName,
      phone,
      bio,
      governorateId,
      wilayaId,
      avatarAction,
    })
  }, [user, displayName, phone, bio, governorateId, wilayaId, avatarAction])

  const { allowLeave } = useDiscardChangesGuard(hasUnsavedChanges)

  // Handle Save
  const handleSave = async () => {
    // 1. Local Validation
    const validation = validateProfileForm({ displayName, phone, bio }, user)
    // A governorate is saved only with its wilaya, so say so instead of dropping the choice.
    const isWilayaMissing = governorateId !== null && wilayaId === null && governorateId !== (user?.governorateId ?? null)
    if (!validation.isValid || isWilayaMissing) {
      setErrors({ ...validation.errors, wilaya: isWilayaMissing ? 'اختر الولاية' : undefined })
      return
    }
    setErrors({})
    if (isPasswordNeeded && !currentPassword) {
      setPasswordPrompt('أدخل كلمة المرور الحالية')
      return
    }

    try {
      setLoading(true)

      // 2. Upload avatar if a new local image was selected
      let uploadedAvatarUrl: string | null = null
      if (avatarAction === 'uploaded' && localAvatarUri) {
        if (localAvatarUri.startsWith('http://') || localAvatarUri.startsWith('https://')) {
          uploadedAvatarUrl = localAvatarUri
        } else {
          try {
            const preparedAvatar = await prepareImageForUpload(localAvatarUri)
            const filePayload = buildUploadFilePayload(preparedAvatar, 'avatar')
            if (filePayload) {
              const formData = new FormData()
              appendFilePart(formData, 'file', filePayload)
              const uploadRes = await uploadsApi.single(formData)
              uploadedAvatarUrl = uploadRes.data?.url ?? null
            }
          } catch {
            uploadedAvatarUrl = null
          }
        }
      }

      // If avatar upload was attempted but failed or produced no URL, abort save immediately
      if (shouldBlockForFailedAvatarUpload(avatarAction, uploadedAvatarUrl)) {
        toastService.show({ kind: 'error', title: 'تعذر رفع الصورة، حاول مرة أخرى' })
        return
      }
      // A save that is refused and tried again must not upload the same picture twice.
      if (uploadedAvatarUrl) setLocalAvatarUri(uploadedAvatarUrl)

      // 3. Build minimal PATCH payload
      const patch = buildProfilePatch(user, {
        displayName,
        phone,
        bio,
        governorateId,
        wilayaId,
        avatarAction,
        uploadedAvatarUrl,
        currentPassword,
      })

      // If no fields changed, inform user and exit
      if (Object.keys(patch).length === 0) {
        toastService.show({ kind: 'info', title: 'لم يتم تغيير أي بيانات' })
        return
      }

      // 4. Send PATCH /users/me
      const withPresses = keepingPresses()
      const res = await usersApi.updateProfile(patch)

      if (res.data) {
        // 5. Update authStore once with server response
        useAuthStore.setState((state) => ({
          user: state.user
            ? withPresses({ ...state.user, ...res.data, avatar: res.data.avatarUrl ?? undefined })
            : res.data,
        }))

        // 6. Invalidate active queries
        const currentUserId = res.data.id || useAuthStore.getState().user?.id
        await invalidateProfileQueries(queryClient, currentUserId)

        // 7. Mark saved and return
        allowLeave()
        toastService.show({ kind: 'success', title: 'تم حفظ التعديلات' })
        router.back()
      }
    } catch (err: unknown) {
      const responseStatus =
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        typeof err.response === 'object' &&
        err.response !== null &&
        'status' in err.response &&
        typeof err.response.status === 'number'
          ? err.response.status
          : undefined
      const status = axios.isAxiosError(err) ? err.response?.status : responseStatus

      // A verified phone changes only with the current password; the server says which is wrong or missing
      if (getApiErrorCode(err) === 'STEP_UP_REQUIRED') {
        setPasswordPrompt(getMutationErrorMessage(err, 'أدخل كلمة المرور الحالية'))
        return
      }

      // 429 Rate Limit
      if (status === 429) {
        toastService.show({ kind: 'error', title: getPublishRateLimitErrorMessage(err) })
        return
      }

      // 400 Validation / S7 Field Errors
      if (status === 400) {
        const { fieldErrors, nonFieldErrors } = mapProfileBackendErrors(err)
        if (Object.keys(fieldErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...fieldErrors }))
        }
        if (nonFieldErrors.length > 0) {
          toastService.show({ kind: 'error', title: nonFieldErrors.join(' - ') })
        } else if (Object.keys(fieldErrors).length === 0) {
          showErrorDialog(err, 'البيانات المدخلة غير صحيحة', 'خطأ في البيانات')
        }
        return
      }

      // Network / 5xx / Fallback via showErrorDialog
      showErrorDialog(err, 'حدث خطأ أثناء التحديث')
    } finally {
      setLoading(false)
    }
  }

  return {
    displayName,
    email: user?.email || '',
    phone,
    bio,
    errors,
    change,
    passwordStep: isPasswordNeeded
      ? { value: currentPassword, message: passwordPrompt, onChange: setCurrentPassword }
      : undefined,

    governorateId,
    governorateName,
    wilayaId,
    wilayaName,
    changePlace,

    displayAvatar,
    showAvatarSheet,
    setShowAvatarSheet,
    handlePickImage,
    pickFromGallery,
    pickFromCamera,
    handleDeleteAvatar,

    loading,
    handleSave,
    handleBackPress: () => router.back(),
    hasUnsavedChanges,
  }
}
