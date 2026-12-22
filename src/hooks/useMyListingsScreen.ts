import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useListingNavigation } from '../navigation/useListingNavigation'
import { useAllMyListings } from './useAllMyListings'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'
import { resolveOwnerActionSuccessToastTitle } from '../utils/listing-detail/ownerActionToast'
import { toastService, type ActionSheetOption } from '../store/toastStore'
import { useAuthStore } from '../store/authStore'
import { promptProfilePhoneRequired } from '../utils/profilePhoneGuard'
import { MyListingEntityType, MyListingItem } from '../types/my-listings.types'
import { MY_LISTINGS_SECTIONS_CONFIG } from '../components/profile/my-listings/sections.config'
import { GroupedSectionData } from '../components/profile/my-listings/MyListingsAllView'
import type { OwnerAction } from '../components/listing-detail/OwnerManageBar'
import { parseListingStatus } from '../utils/listing-detail/listingStatus'
import {
  buildSectionOwnerActions,
  isOwnerStatusSection,
  sendOwnerStatusCommand,
  type OwnerStatusSection,
} from '../utils/listing-status/ownerStatusCommands'
import {
  getOwnerStatusErrorMessage,
  OWNER_STATUS_FALLBACK_MESSAGE,
  showOwnerStatusError,
} from '../utils/listing-status/ownerStatusErrors'
import { setOperatorAvailability } from '../utils/listing-detail/operatorAvailability'
import { readObjectField } from '../utils/readObjectField'
import {
  OPERATOR_AVAILABLE_SUB_FILTER,
  OPERATOR_UNAVAILABLE_SUB_FILTER,
  operatorAvailabilityLabel,
} from '../constants/operators'

const STATUS_OPTION_CONFIRM_DELAY_MS = 400

function isMyListingEditSupported(entityType: MyListingEntityType): boolean {
  return (
    entityType === 'car' ||
    entityType === 'bus' ||
    entityType === 'equipment' ||
    entityType === 'part' ||
    entityType === 'service'
  )
}

function showStatusSheet(options: ActionSheetOption[]): void {
  if (options.length === 0) {
    toastService.show({ kind: 'warning', title: 'لا يوجد إجراءات متاحة لهذه الحالة' })
    return
  }
  toastService.showActionSheet({ title: 'تغيير الحالة', options })
}

export function useMyListingsScreen() {
  const { openListing, editListing } = useListingNavigation()
  const queryClient = useQueryClient()
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [activeSubFilter, setActiveSubFilter] = useState<string>('all')
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const isChangingStatus = useRef(false)
  const statusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current)
        statusTimeoutRef.current = null
      }
    }
  }, [])

  const {
    items,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useAllMyListings(activeCategory)

  const filteredData = useMemo(() => {
    const categoryEntityType = MY_LISTINGS_SECTIONS_CONFIG.find((config) => config.categoryId === activeCategory)?.entityType
    return items.filter((item) => {
      // 1. Check Category Match
      if (activeCategory !== 'all' && categoryEntityType !== item.entityType) {
        return false
      }

      // 2. Check SubFilter Match
      if (!activeSubFilter || activeSubFilter === 'all' || activeSubFilter.startsWith('all_')) {
        return true
      }

      // Normalized Status filters
      if (activeSubFilter === 'ACTIVE') {
        return item.normalizedStatus === 'active'
      }
      if (activeSubFilter === 'DRAFT') {
        return item.normalizedStatus === 'draft'
      }
      if (activeSubFilter === 'EXPIRED') {
        return item.normalizedStatus === 'expired'
      }
      
      if (activeSubFilter === 'ARCHIVED') {
        return item.rawStatus === 'ARCHIVED'
      }

      if (activeSubFilter === OPERATOR_AVAILABLE_SUB_FILTER || activeSubFilter === OPERATOR_UNAVAILABLE_SUB_FILTER) {
        const isAvailableForWork = readObjectField(item.raw, 'isAvailableForWork')
        return (
          item.entityType === 'operator' &&
          typeof isAvailableForWork === 'boolean' &&
          isAvailableForWork === (activeSubFilter === OPERATOR_AVAILABLE_SUB_FILTER)
        )
      }

      // Entity-specific granular subfilters (exact match per section; never shadow busType/equipmentType with dealType)
      const raw: Record<string, unknown> =
        item.raw && typeof item.raw === 'object' ? Object.fromEntries(Object.entries(item.raw)) : {}
      const dealType = typeof raw.dealType === 'string' ? raw.dealType.toUpperCase() : ''

      if (activeSubFilter === 'SALE_WITH_CONTRACT') {
        return item.entityType === 'bus' && dealType === 'SALE' && raw.hasContract === true
      }
      if (dealType === activeSubFilter) return true
      if (
        item.entityType === 'bus' &&
        typeof raw.busType === 'string' &&
        raw.busType.toUpperCase() === activeSubFilter
      ) {
        return true
      }
      if (
        item.entityType === 'equipment' &&
        typeof raw.equipmentType === 'string' &&
        raw.equipmentType.toUpperCase() === activeSubFilter
      ) {
        return true
      }
      if (
        item.entityType === 'part' &&
        typeof raw.partCategory === 'string' &&
        raw.partCategory.toUpperCase() === activeSubFilter
      ) {
        return true
      }
      if (
        item.entityType === 'service' &&
        typeof raw.serviceType === 'string' &&
        raw.serviceType.toUpperCase() === activeSubFilter
      ) {
        return true
      }
      if (typeof raw.condition === 'string' && raw.condition.toUpperCase() === activeSubFilter) {
        return true
      }

      return false
    })
  }, [items, activeCategory, activeSubFilter])

  const handleSelectCategory = useCallback((categoryId: string) => {
    setActiveCategory(categoryId)
    setActiveSubFilter('all') // reset sub-filter on category tab switch
  }, [])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } finally {
      setIsRefreshing(false)
    }
  }, [refetch])

  const {
    getBusyAction,
    handleDelete,
    handleCancelDeletionRequest,
  } = useMyListingOwnerActions()

  const handleEdit = useCallback(
    (item: MyListingItem) => {
      if (
        (item.entityType === 'car' || item.entityType === 'bus' || item.entityType === 'part') &&
        (item.rawStatus === 'SOLD' || item.rawStatus === 'SUSPENDED')
      ) {
        toastService.show({
          kind: 'warning',
          title: 'لا يمكن تعديل الإعلان إذا كان مباعاً أو موقوفاً',
        })
        return
      }

      void editListing(item.entityType, item.id)
    },
    [editListing]
  )

  const handleView = useCallback(
    (item: MyListingItem) => {
      openListing(item.entityType, item.id)
    },
    [openListing]
  )

  const categoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {
      all: items.length,
      cars: 0,
      buses: 0,
      equipment: 0,
      parts: 0,
      services: 0,
      operators: 0,
    }
    for (const item of items) {
      const category = MY_LISTINGS_SECTIONS_CONFIG.find((config) => config.entityType === item.entityType)?.categoryId
      if (category) counts[category] += 1
    }
    return counts
  }, [items])

  const groupedSections = useMemo<GroupedSectionData[]>(() => {
    if (activeCategory !== 'all') return []
    return MY_LISTINGS_SECTIONS_CONFIG.map((config) => ({
      config,
      items: filteredData.filter((item) => item.entityType === config.entityType),
    })).filter((section) => section.items.length > 0)
  }, [activeCategory, filteredData])

  const switchOperatorAvailability = useCallback(
    async (id: string, isAvailableForWork: boolean) => {
      try {
        await setOperatorAvailability(queryClient, id, isAvailableForWork)
      } catch (err: unknown) {
        toastService.show({ kind: 'error', title: getOwnerStatusErrorMessage(err) })
      }
    },
    [queryClient]
  )

  const confirmStatusChange = useCallback(
    (item: MyListingItem, section: OwnerStatusSection, version: number, action: OwnerAction) => {
      if (!isMountedRef.current || isChangingStatus.current) return

      if (action.id === 'restore' || action.id === 'submit') {
        const user = useAuthStore.getState().user
        if (!user?.phone) {
          promptProfilePhoneRequired()
          return
        }
      }

      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current)
      }

      // Add a slight delay to allow the bottom sheet Modal to unmount
      // before the confirm Modal attempts to mount (fixes iOS Modal collision)
      statusTimeoutRef.current = setTimeout(() => {
        statusTimeoutRef.current = null
        if (!isMountedRef.current) return
        toastService.confirm({
          title: action.confirmTitle || 'تأكيد الإجراء',
          message: action.confirmMessage || 'هل أنت متأكد من تغيير حالة الإعلان؟',
          intent: action.tone === 'danger' ? 'danger' : 'primary',
          confirmLabel: action.confirmLabel || 'تأكيد',
          cancelLabel: 'إلغاء',
          onConfirm: async () => {
            if (isChangingStatus.current) return
            isChangingStatus.current = true
            try {
              await sendOwnerStatusCommand(queryClient, {
                section,
                id: item.id,
                version,
                actionId: action.id,
              })
              await refetch()
              toastService.show({
                kind: 'success',
                title: resolveOwnerActionSuccessToastTitle(action.id),
              })
            } catch (err: unknown) {
              showOwnerStatusError(err, {
                onAddImages: () => {
                  void editListing(item.entityType, item.id, undefined, 'images')
                },
                onStaleVersion: () => {
                  void handleRefresh()
                },
              })
            } finally {
              isChangingStatus.current = false
            }
          },
        })
      }, STATUS_OPTION_CONFIRM_DELAY_MS)
    },
    [queryClient, refetch, editListing, handleRefresh]
  )

  const handleStatusChange = useCallback(
    (item: MyListingItem) => {
      if (item.entityType === 'operator') {
        const isAvailableForWork = readObjectField(item.raw, 'isAvailableForWork')
        if (typeof isAvailableForWork !== 'boolean') {
          showStatusSheet([])
          return
        }
        showStatusSheet([
          {
            text: operatorAvailabilityLabel(!isAvailableForWork),
            icon: isAvailableForWork ? 'pause-circle-outline' : 'checkmark-circle-outline',
            onPress: () => {
              void switchOperatorAvailability(item.id, !isAvailableForWork)
            },
          },
        ])
        return
      }

      if (!isOwnerStatusSection(item.entityType)) return
      const section = item.entityType
      // Every status change sends the row's version; a row without one is reloaded, never sent
      // with a guessed version the server would refuse.
      const { version } = item
      if (version === undefined) {
        toastService.show({ kind: 'error', title: OWNER_STATUS_FALLBACK_MESSAGE })
        void handleRefresh()
        return
      }
      const statusActions = buildSectionOwnerActions(
        section,
        parseListingStatus(item.rawStatus),
        readObjectField(item.raw, 'dealType'),
      ).filter((action) => action.id !== 'edit' && action.id !== 'delete')

      showStatusSheet(
        statusActions.map((action) => ({
          text: action.label,
          icon: action.icon,
          onPress: () => confirmStatusChange(item, section, version, action),
        }))
      )
    },
    [switchOperatorAvailability, confirmStatusChange, handleRefresh]
  )

  return {
    activeCategory,
    activeSubFilter,
    handleSelectCategory,
    setActiveSubFilter,
    filteredData,
    categoryCounts,
    groupedSections,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    handleRefresh,
    isRefreshing,
    handleDelete,
    handleEdit,
    handleView,
    handleStatusChange,
    handleCancelDeletionRequest,
    getBusyAction,
    isEditSupported: isMyListingEditSupported,
  }
}
