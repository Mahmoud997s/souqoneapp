export const CLIENT_CONTRACT_VERSION = 4 as const

export const CLIENT_CONTRACT_HEADER = 'X-Client-Contract' as const

export const CLIENT_CONTRACT_UPGRADE_MESSAGE =
  'نسخة التطبيق قديمة. حدّث التطبيق علشان تكمل.'

export const APP_UPDATE_URLS = {
  ios: 'https://apps.apple.com/app/id6841647801',
  android: 'market://details?id=com.souqone.app',
  androidFallback: 'https://play.google.com/store/apps/details?id=com.souqone.app',
} as const
