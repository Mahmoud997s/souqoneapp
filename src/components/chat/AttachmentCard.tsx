import React, { useRef, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Linking, ActivityIndicator, Platform, Share } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { toastService } from '../../store/toastStore'

interface Props {
  fileName: string
  fileSize?: string
  fileType?: string
  url: string
  isOwn: boolean
  uploadProgress?: number
  onCancelUpload?: () => void
}

type IoniconsName = keyof typeof Ionicons.glyphMap

interface AttachmentTypeStyle {
  bg: string
  text: string
  icon: IoniconsName
  label: string
}

const TYPE_STYLES: Record<string, AttachmentTypeStyle> = {
  pdf: { bg: Colors.iosRedSoftBg, text: Colors.coralDanger, icon: 'document-text', label: 'PDF' },
  doc: { bg: Colors.blueSoft10, text: Colors.primaryStrong, icon: 'document', label: 'DOC' },
  xls: { bg: Colors.mintSoftBg, text: Colors.forestBadgeText, icon: 'stats-chart', label: 'XLS' },
  default: { bg: Colors.scrimDark05, text: Colors.textMuted, icon: 'document-attach', label: 'FILE' },
}

function getStyle(type: string) {
  const ext = (type || '').toLowerCase()
  if (ext.includes('pdf')) return TYPE_STYLES.pdf
  if (ext.includes('doc') || ext.includes('word')) return TYPE_STYLES.doc
  if (ext.includes('xls') || ext.includes('sheet')) return TYPE_STYLES.xls
  return TYPE_STYLES.default
}

const OPEN_ERROR_TITLE = 'تعذر فتح الملف. تأكد من الاتصال وحاول مرة أخرى.'

function showOpenError() {
  toastService.show({ kind: 'error', title: OPEN_ERROR_TITLE })
}

function toSafeFileName(fileName: string, url: string): string {
  const fromUrl = url.split('?')[0].split('/').pop() || ''
  const base = (fileName || fromUrl || 'file').replace(/[\\/:*?"<>|\s]+/g, '_')
  return base.slice(-80) || 'file'
}

export function AttachmentCard({
  fileName,
  fileSize,
  fileType,
  url,
  isOwn,
  uploadProgress,
  onCancelUpload,
}: Props) {
  const style = getStyle(fileType || fileName)
  const isUploading = typeof uploadProgress === 'number'
  const metaText = [fileSize, style.label].filter(Boolean).join(' · ')
  const [isOpening, setIsOpening] = useState(false)
  const openingRef = useRef(false)

  const handleOpen = async () => {
    if (isUploading || openingRef.current || !url) return
    openingRef.current = true
    setIsOpening(true)
    try {
      if (Platform.OS === 'ios' && /^https?:\/\//i.test(url)) {
        // Download to cache, then hand the local file to the system share/preview sheet
        const dir = new Directory(Paths.cache, 'chat-attachments')
        dir.create({ intermediates: true, idempotent: true })
        const target = new File(dir, `${Date.now()}-${toSafeFileName(fileName, url)}`)
        const file = await File.downloadFileAsync(url, target, { idempotent: true })
        await Share.share({ url: file.uri })
        return
      }
      const supported = await Linking.canOpenURL(url)
      if (supported) {
        await Linking.openURL(url)
      } else {
        showOpenError()
      }
    } catch {
      showOpenError()
    } finally {
      openingRef.current = false
      setIsOpening(false)
    }
  }

  return (
    <View style={[s.wrapper, isOwn ? s.own : s.other]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleOpen}
        disabled={isOpening}
        style={s.container}
        testID="chat-attachment-open-btn"
        accessibilityRole="button"
        accessibilityLabel={fileName || 'ملف مرفق'}
      >
        <View style={[s.iconBox, { backgroundColor: style.bg }]}>
          <Ionicons name={style.icon} size={22} color={style.text} />
        </View>
        <View style={s.info}>
          <Text style={s.name} numberOfLines={1} ellipsizeMode="tail">
            {fileName || 'ملف مرفق'}
          </Text>
          <Text style={s.size} numberOfLines={1}>
            {isUploading ? `جاري الرفع ${uploadProgress}%` : metaText}
          </Text>
        </View>
        {isUploading && onCancelUpload ? (
          <TouchableOpacity
            onPress={onCancelUpload}
            style={s.actionBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="إلغاء الرفع"
            testID="chat-upload-cancel-btn"
          >
            <Ionicons name="close-circle" size={22} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : isOpening ? (
          <View style={s.actionBtn} testID="chat-attachment-opening-spinner">
            <ActivityIndicator size="small" color={Colors.primaryStrong} />
          </View>
        ) : (
          <View style={s.actionBtn}>
            <Ionicons name="download-outline" size={20} color={Colors.primaryStrong} />
          </View>
        )}
      </TouchableOpacity>
      {isUploading ? (
        <View style={s.progressTrack} testID="chat-upload-progress-bar">
          <View style={[s.progressFill, { width: `${Math.max(5, Math.min(100, uploadProgress))}%` }]} />
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  wrapper: {
    borderRadius: 12,
    width: 230,
    overflow: 'hidden',
  },
  own: { backgroundColor: Colors.whiteAlpha50 },
  other: { backgroundColor: Colors.gray50Surface },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 10,
  },
  info: { flex: 1, alignItems: 'flex-start' },
  name: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.primaryDeep,
    writingDirection: 'rtl',
    textAlign: 'left',
    marginBottom: 2,
  },
  size: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.textMuted,
    writingDirection: 'rtl',
    textAlign: 'left',
  },
  actionBtn: {
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: 4,
  },
  progressTrack: {
    height: 3,
    width: '100%',
    backgroundColor: Colors.scrimDark10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primaryStrong,
  },
})
