// Mirrors backend souqone/souqOneOm apps/api/src/uploads/chat-media.constants.ts (CHAT_MEDIA_RULES)

const MB = 1024 * 1024

export const CHAT_MEDIA_MAX_BYTES = {
  IMAGE: 10 * MB,
  PDF: 10 * MB,
  AUDIO: 5 * MB,
} as const

export const CHAT_EXTENSION_MIME_MAP: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
  pdf: 'application/pdf',
  m4a: 'audio/m4a',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
  wav: 'audio/wav',
}

export const CHAT_ALLOWED_MIME_TYPES: readonly string[] = [
  ...Array.from(new Set(Object.values(CHAT_EXTENSION_MIME_MAP))),
  'image/jpg',
  'audio/x-m4a',
  'audio/mp3',
  'audio/x-wav',
  'video/mp4',
]

export const CHAT_DOCUMENT_PICKER_TYPES: readonly string[] = Array.from(
  new Set(Object.values(CHAT_EXTENSION_MIME_MAP)),
)

export const CHAT_UNSUPPORTED_FILE_ERROR_AR =
  'نوع الملف غير مدعوم. يُسمح بالصور وملفات PDF والصوت فقط'
