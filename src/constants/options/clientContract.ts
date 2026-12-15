export const CLIENT_CONTRACT_VERSION = 2 as const

export const CLIENT_CONTRACT_HEADER = 'X-Client-Contract' as const

export const CLIENT_CONTRACT_UPGRADE_MESSAGE =
  'نسخة التطبيق قديمة. حدّث التطبيق علشان تكمل.'

export const APP_UPDATE_URLS = {
  ios: 'https://testflight.apple.com/',
  android: 'https://play.google.com/store',
} as const
