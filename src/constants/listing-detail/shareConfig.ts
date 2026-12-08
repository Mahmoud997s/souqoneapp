import { buildListingShareUrl } from '../../navigation/listingRoutes'

/**
 * Listing Detail Sharing Configuration
 *
 * APP_NAME: Canonical Arabic spelling confirmed dominant across 18+ codebase files.
 * SHARE_LINK_ENABLED: Enabled now that souqoneom.com/s/<type>/<id> universal links
 * and app/s/[type]/[id].tsx redirect route are wired in mobile.
 */
export const APP_NAME = 'سوق ون'

export const SHARE_LINK_ENABLED = true

export { buildListingShareUrl }
