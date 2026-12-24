import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { OwnerStatusDot } from '../../../../components/cards/parts/OwnerStatusMark'
import { Colors } from '../../../../constants/colors'
import type { OwnerCardStatus } from '../../../../utils/listing-status/ownerCardState'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { Notice, NoticeTone } from '../../model/detailPage.types'
import { DETAIL, detailText } from '../parts/detailTokens'
import { TextButton } from '../parts/TextButton'

const TONES = {
  warning: {
    icon: 'information-circle-outline',
    ground: Colors.cardNoteSurface,
    edge: Colors.warningBorder,
    ink: Colors.cardNoteText,
  },
  danger: { icon: 'eye-off-outline', ground: Colors.dangerBg, edge: Colors.dangerBorder, ink: Colors.dangerDarkText },
} as const satisfies Record<NoticeTone, object>

export function NoticeBlock({ notice, action }: { notice: Notice; action?: React.ReactNode }) {
  const { icon, ground, edge, ink } = TONES[notice.tone]
  return (
    <View testID={`detail-notice-${notice.tone}`} style={[s.card, { backgroundColor: ground, borderColor: edge }]} accessibilityRole="alert">
      <Ionicons name={icon} size={20} color={ink} />
      <View style={s.words}>
        <Text style={[detailText.strong, { color: ink }]}>{notice.title}</Text>
        <Text style={[detailText.muted, { color: ink }]}>{notice.text}</Text>
      </View>
      {action}
    </View>
  )
}

/** Tells the owner that the admins hid it, why, and where to turn. */
export function HiddenBlock({ ownNoun, reason }: { ownNoun: string; reason: string | null }) {
  const why = reason?.trim() ? `السبب: ${reason.trim()}. ` : ''
  return (
    <NoticeBlock
      notice={{ tone: 'danger', title: `${ownNoun} مخفي من إدارة سوق ون`, text: `${why}لا يظهر لأي مستخدم آخر.` }}
      action={<TextButton testID="btn-hidden-support" label="الدعم" onPress={openSupportMail} />}
    />
  )
}

/** The owner asked the admins to delete their profile, and may still take that back. */
export function PendingDeletionBlock({ requestedAtLabel, onCancel }: { requestedAtLabel: string; onCancel: (() => void) | null }) {
  const notice: Notice = {
    tone: 'warning',
    title: 'طلب حذف الملف قيد المراجعة',
    text: `قدمته ${requestedAtLabel}. يبقى ملفك ظاهراً وقابلاً للتعديل حتى المراجعة.`,
  }
  return <NoticeBlock notice={notice} action={onCancel ? <TextButton testID="btn-cancel-deletion" label="إلغاء الطلب" onPress={onCancel} /> : null} />
}

export interface OwnerStripProps {
  noun: string
  status: OwnerCardStatus
  /** Null when there is no other status to choose. */
  onManage: (() => void) | null
}

/** Tells the owner that this is the page of their own ad, and where the ad stands. */
export function OwnerStripBlock({ noun, status, onManage }: OwnerStripProps) {
  return (
    <View testID="detail-owner-strip" style={[s.card, s.strip]}>
      <OwnerStatusDot tone={status.tone} />
      <Text style={detailText.strong}>{noun}</Text>
      <View style={s.status}>
        <Text style={detailText.muted}>{status.label}</Text>
      </View>
      <View style={s.words} />
      {onManage ? <TextButton testID="btn-strip-manage" label="تغيير الحالة" onPress={onManage} /> : null}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: DETAIL.pageSide,
    paddingHorizontal: DETAIL.cardPadding,
    paddingVertical: DETAIL.inner,
    borderRadius: DETAIL.cardRadius,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  words: { flex: 1 },
  strip: { borderColor: Colors.homeEdge, backgroundColor: Colors.white, paddingVertical: 4 },
  status: { paddingHorizontal: 10, borderRadius: 100, borderWidth: 1, borderColor: Colors.cardDivider, backgroundColor: Colors.cardSoftSurface },
})
