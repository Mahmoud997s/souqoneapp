import { useCallback } from 'react'
import { Share } from 'react-native'
import { BaseDetailViewModel } from '../../../types/listingDetail.types'
import { APP_NAME, SHARE_LINK_ENABLED, buildListingShareUrl } from '../../../constants/listing-detail/shareConfig'

export interface ShareListingConfig {
  shareTitle: string
  /** Which section's link is shared. Cars when omitted. */
  entityType?: string
}

export interface UseShareListingReturn {
  share: () => Promise<void>
}

/**
 * Builds the text message to be shared.
 * Appends the listing URL only when includeLink is true.
 */
export function buildShareMessage(
  title: string,
  id: string,
  includeLink: boolean = SHARE_LINK_ENABLED,
  entityType: string = 'LISTING'
): string {
  const base = `${title} - ${APP_NAME}`
  if (!includeLink) {
    return base
  }
  return `${base}\n${buildListingShareUrl(entityType, id)}`
}

/**
 * useShareListing
 * Hook for sharing a listing via React Native's native Share API.
 */
export function useShareListing(
  vm: Pick<BaseDetailViewModel, 'id'> | null | undefined,
  cfg: ShareListingConfig
): UseShareListingReturn {
  const vmId = vm?.id
  const share = useCallback(async () => {
    if (!vmId) return
    try {
      const message = buildShareMessage(cfg.shareTitle, vmId, SHARE_LINK_ENABLED, cfg.entityType)
      await Share.share({ message })
    } catch {
      // User dismissed share sheet or platform error
    }
  }, [vmId, cfg.shareTitle, cfg.entityType])

  return { share }
}
