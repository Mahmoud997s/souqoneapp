import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { AxiosResponse } from 'axios'
import { useLocalSearchParams, router } from 'expo-router'
import { equipmentApi } from '../../../src/api/equipment'
import { EquipmentDetailApi } from '../../../src/types/equipmentDetailApi.types'
import { EQUIPMENT_WIZARD_IMAGES_STEP, useEquipmentWizardStore } from '../../../src/store/equipmentWizardStore'
import { ListingStates, type ListingStateKind } from '../../../src/components/states/ListingStates'
import { parseEditStartStep } from '../../../src/navigation/listingRoutes'
import { getDetailErrorKind } from '../../../src/utils/listing-detail/getDetailErrorKind'

function mapErrorToListingStateKind(error: unknown): Exclude<ListingStateKind, 'loading'> {
  const kind = getDetailErrorKind(error)
  if (kind === 'offline' || kind === 'timeout' || kind === 'serverError' || kind === 'notFound') {
    return kind
  }
  return 'error'
}

export default function EditEquipmentLoaderScreen() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string | string[] }>()
  const startAt = parseEditStartStep(step)
  const initEditMode = useEquipmentWizardStore((s) => s.initEditMode)
  const goToStep = useEquipmentWizardStore((s) => s.goToStep)
  const [errorState, setErrorState] = useState<{ raw: unknown } | null>(null)
  const activeRequestKeyRef = useRef<string | null>(null)
  const requestIdRef = useRef(0)
  const isMountedRef = useRef(true)

  const load = useCallback(async () => {
    if (!id || activeRequestKeyRef.current === id) return
    activeRequestKeyRef.current = id
    const thisRequestId = ++requestIdRef.current
    setErrorState(null)
    try {
      const res = (await equipmentApi.getById(id)) as AxiosResponse<EquipmentDetailApi> | EquipmentDetailApi
      if (!isMountedRef.current || requestIdRef.current !== thisRequestId) return
      const listing = res && typeof res === 'object' && 'data' in res ? res.data : res

      initEditMode(listing)
      if (startAt === 'images') {
        goToStep(EQUIPMENT_WIZARD_IMAGES_STEP)
      }
      router.replace('/equipment/new')
    } catch (err: unknown) {
      if (!isMountedRef.current || requestIdRef.current !== thisRequestId) return
      setErrorState({ raw: err })
    } finally {
      if (activeRequestKeyRef.current === id) {
        activeRequestKeyRef.current = null
      }
    }
  }, [id, initEditMode, goToStep, startAt])

  useEffect(() => {
    isMountedRef.current = true
    if (id) {
      load()
    }
    return () => {
      requestIdRef.current += 1
      activeRequestKeyRef.current = null
    }
  }, [id, load])

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const handleBack = useCallback(() => {
    router.back()
  }, [])

  if (!id) {
    return (
      <ListingStates
        kind="notFound"
        title="الإعلان غير موجود"
        subtitle="تعذر العثور على معرّف إعلان المعدة المطلوب تعديله."
        onBack={handleBack}
      />
    )
  }

  if (errorState) {
    const detailKind = mapErrorToListingStateKind(errorState.raw)
    return (
      <ListingStates
        kind={detailKind}
        title={detailKind === 'error' ? 'تعذر تحميل بيانات المعدة' : undefined}
        subtitle={
          detailKind === 'error'
            ? 'حدث خطأ غير متوقع أثناء جلب بيانات إعلان المعدة. يرجى المحاولة مرة أخرى.'
            : undefined
        }
        onRetry={load}
        onBack={handleBack}
      />
    )
  }

  return (
    <ListingStates
      kind="loading"
      onBack={handleBack}
    />
  )
}
