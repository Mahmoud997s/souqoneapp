import { Config } from '../constants/config'

const ABSOLUTE_URL = /^(https?|file|content):/

/**
 * The address of an uploaded file. The server sends some as a path ("/uploads/x.jpg"),
 * and it serves those at its root, not under the API prefix.
 */
export function resolveUploadUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (ABSOLUTE_URL.test(url)) return url
  return `${Config.socketUrl}${url.startsWith('/') ? '' : '/'}${url}`
}
