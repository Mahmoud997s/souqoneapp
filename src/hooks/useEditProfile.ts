import axios from 'axios'
import { useState, useEffect, useMemo, useRef } from 'react'
import { BackHandler } from 'react-native'
import { router, usePreventRemove } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import * as Haptics from 'expo-haptics'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { uploadsApi } from '../api/uploads'
import { locationsApi } from '../api/locations'
import { queryClient } from '../api/queryClient'
import { GovernorateRef, WilayaRef } from '../types/location.types'
import { Config } from '../constants/config'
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
import { normalizeArabic } from '../utils/arabicNormalize'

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

export function useEditProfile() {
  const { user } = useAuthStore()

  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(normalizeOmaniPhoneDigits(user?.phone))
  const [bio, setBio] = useState(user?.bio || '')

  // Focus & Inline Errors
  const [focusedField, setFocusedField] = useState<string | null>(null)
  const [errors, setErrors] = useState<{ displayName?: string; phone?: string; bio?: string }>({})

  // Set once the server asks for the password before changing a verified phone
  const [passwordPrompt, setPasswordPrompt] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')

  // Location IDs & Display Names
  const [governorateId, setGovernorateId] = useState<number | null>(null)
  const [governorateName, setGovernorateName] = useState('')
  const [wilayaId, setWilayaId] = useState<number | null>(null)
  const [wilayaName, setWilayaName] = useState('')

  // Avatar Management:
  // avatarAction: 'unchanged' | 'deleted' | 'uploaded'
  const [avatarAction, setAvatarAction] = useState<'unchanged' | 'deleted' | 'uploaded'>('unchanged')
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAvatarSheet, setShowAvatarSheet] = useState(false)

  // Navigation & Dialog Guards
  const isSaveSuccessfulRef = useRef(false)
  const isShowingConfirmRef = useRef(false)

  // Location Selector Modal State
  const [modalType, setModalType] = useState<'governorate' | 'wilaya' | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [governoratesList, setGovernoratesList] = useState<GovernorateRef[]>([])
  const [wilayasList, setWilayasList] = useState<WilayaRef[]>([])

  // Initialize fields from authenticated user
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '')
      setEmail(user.email || '')
      setPhone(normalizeOmaniPhoneDigits(user.phone))
      setBio(user.bio || '')
      setGovernorateId(user.governorateId || null)
      setWilayaId(user.wilayaId || null)
      setGovernorateName(user.governorateRef?.nameAr || user.governorate || '')
      setWilayaName(user.wilayaRef?.nameAr || user.city || '')
      setAvatarAction('unchanged')
      setLocalAvatarUri(null)
      setErrors({})
      setPasswordPrompt(null)
      setCurrentPassword('')
    }
  }, [user])

  // Clear field errors on change
  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value)
    if (errors.displayName) {
      setErrors((prev) => ({ ...prev, displayName: undefined }))
    }
  }

  const handlePhoneChange = (value: string) => {
    setPhone(value)
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: undefined }))
    }
  }

  const handleBioChange = (value: string) => {
    setBio(value)
    if (errors.bio) {
      setErrors((prev) => ({ ...prev, bio: undefined }))
    }
  }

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
    const rawStored = user?.avatarUrl || user?.avatar
    if (!rawStored) return null
    if (rawStored.startsWith('http://') || rawStored.startsWith('https://')) {
      return rawStored
    }
    return `${Config.apiUrl}${rawStored.startsWith('/') ? '' : '/'}${rawStored}`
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

  const handlePickImage = () => setShowAvatarSheet(true)

  // Location Pickers
  const openGovernoratePicker = async () => {
    setSearchQuery('')
    setModalType('governorate')
    if (governoratesList.length === 0) {
      setLoadingLocations(true)
      try {
        const data = await locationsApi.getGovernorates()
        setGovernoratesList(data)
      } catch (err: unknown) {
        showErrorDialog(err, 'تعذر تحميل قائمة المحافظات')
      } finally {
        setLoadingLocations(false)
      }
    }
  }

  const openWilayaPicker = async () => {
    if (!governorateId) {
      toastService.show({ kind: 'info', title: 'يرجى اختيار المحافظة أولاً' })
      return
    }
    setSearchQuery('')
    setModalType('wilaya')
    setLoadingLocations(true)
    try {
      const data = await locationsApi.getWilayas(governorateId)
      setWilayasList(data)
    } catch (err: unknown) {
      showErrorDialog(err, 'تعذر تحميل قائمة الولايات')
    } finally {
      setLoadingLocations(false)
    }
  }

  const handleSelectGovernorate = (gov: GovernorateRef) => {
    Haptics.selectionAsync().catch(() => {})
    setGovernorateId(gov.id)
    setGovernorateName(gov.nameAr)
    setWilayaId(null)
    setWilayaName('')
    setModalType(null)

    setTimeout(() => {
      setModalType('wilaya')
      setLoadingLocations(true)
      locationsApi
        .getWilayas(gov.id)
        .then((data) => setWilayasList(data))
        .catch(() => {})
        .finally(() => setLoadingLocations(false))
    }, 250)
  }

  const handleSelectWilaya = (w: WilayaRef) => {
    Haptics.selectionAsync().catch(() => {})
    setWilayaId(w.id)
    setWilayaName(w.nameAr)
    setModalType(null)
  }

  const filteredList = useMemo(() => {
    const rawList = modalType === 'governorate' ? governoratesList : wilayasList
    if (!searchQuery.trim()) return rawList

    const q = normalizeArabic(searchQuery)
    return rawList.filter((item) => {
      const ar = normalizeArabic(item.nameAr || '')
      const en = (item.nameEn || '').toLowerCase()
      return ar.includes(q) || en.includes(searchQuery.toLowerCase().trim())
    })
  }, [modalType, searchQuery, governoratesList, wilayasList])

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

  // Handle Save
  const handleSave = async () => {
    // 1. Local Validation
    const validation = validateProfileForm({ displayName, phone, bio }, user)
    if (!validation.isValid) {
      setErrors(validation.errors)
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
      const res = await usersApi.updateProfile(patch)

      if (res.data) {
        // 5. Update authStore once with server response
        useAuthStore.setState((state) => ({
          user: state.user
            ? { ...state.user, ...res.data, avatar: res.data.avatarUrl ?? undefined }
            : res.data,
        }))

        // 6. Invalidate active queries
        const currentUserId = res.data.id || useAuthStore.getState().user?.id
        await invalidateProfileQueries(queryClient, currentUserId)

        // 7. Mark saved and return
        isSaveSuccessfulRef.current = true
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

  // Intercept navigation removal (covers iOS swipe back, Android hardware back, and header back button)
  const disablePrevention = usePreventRemove(
    hasUnsavedChanges,
    ({ repeat }) => {
      if (!hasUnsavedChanges || isSaveSuccessfulRef.current) {
        repeat()
        return
      }

      if (isShowingConfirmRef.current) return
      isShowingConfirmRef.current = true

      toastService.confirm({
        title: 'تغييرات غير محفوظة',
        message: 'لديك تعديلات لم يتم حفظها بعد، هل تريد تجاهل التغييرات والخروج؟',
        intent: 'danger',
        confirmLabel: 'تجاهل والخروج',
        cancelLabel: 'متابعة التعديل',
        onCancel: () => {
          isShowingConfirmRef.current = false
        },
        onConfirm: () => {
          isShowingConfirmRef.current = false
          disablePrevention()
          repeat()
        },
      })
    }
  )

  // Android hardware back button fallback
  useEffect(() => {
    const onBackPress = () => {
      if (!hasUnsavedChanges || isSaveSuccessfulRef.current) {
        return false
      }

      if (isShowingConfirmRef.current) return true
      isShowingConfirmRef.current = true

      toastService.confirm({
        title: 'تغييرات غير محفوظة',
        message: 'لديك تعديلات لم يتم حفظها بعد، هل تريد تجاهل التغييرات والخروج؟',
        intent: 'danger',
        confirmLabel: 'تجاهل والخروج',
        cancelLabel: 'متابعة التعديل',
        onCancel: () => {
          isShowingConfirmRef.current = false
        },
        onConfirm: () => {
          isShowingConfirmRef.current = false
          router.back()
        },
      })
      return true
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress)
    return () => subscription.remove()
  }, [hasUnsavedChanges])

  return {
    displayName,
    email,
    phone,
    bio,
    focusedField,
    errors,
    passwordStep: isPasswordNeeded
      ? { value: currentPassword, message: passwordPrompt, onChange: setCurrentPassword }
      : undefined,

    displayAvatar,
    showAvatarSheet,
    loading,

    governorateId,
    governorateName,
    wilayaId,
    wilayaName,

    modalType,
    searchQuery,
    loadingLocations,
    filteredList,

    setDisplayName: handleDisplayNameChange,
    setPhone: handlePhoneChange,
    setBio: handleBioChange,
    setFocusedField,
    setSearchQuery,
    setShowAvatarSheet,
    setModalType,

    handlePickImage,
    pickFromGallery,
    pickFromCamera,
    handleDeleteAvatar,

    openGovernoratePicker,
    openWilayaPicker,
    handleSelectGovernorate,
    handleSelectWilaya,

    handleSave,
    handleBackPress: () => router.back(),
    hasUnsavedChanges,
  }
}
