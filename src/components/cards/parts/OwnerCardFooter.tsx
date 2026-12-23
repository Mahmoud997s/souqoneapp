import React from 'react'
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import type { OwnerCardState } from '../../../utils/listing-status/ownerCardState'
import type { OwnerCardSize } from '../cardSize'
import { rowCardLayout } from '../rowCardLayout'
import { CardText } from './CardText'
import { DRAWN_ONLY } from './drawnOnly'

/** My listings: the card belongs to the person looking at it. */
export interface CardOwner {
  state: OwnerCardState
  /** The server is working on the last thing the owner asked for. */
  isBusy: boolean
  onEdit: () => void
  /** "⋯": the status changes and the delete. */
  onMenu: () => void
}

interface OwnerCardFooterProps {
  owner: CardOwner
  /** Names the listing in what each button says to a screen reader. */
  title: string
  size: OwnerCardSize
  /** The start of the row: the place, or whether an operator takes work. */
  children: React.ReactNode
}

/** "تعديل" and "⋯", in the place of the seller and the contact buttons. */
export function OwnerCardFooter({ owner, title, size, children }: OwnerCardFooterProps) {
  const { state, isBusy, onEdit, onMenu } = owner
  const look = LOOKS[size]
  const button = {
    accessibilityRole: 'button',
    accessibilityState: { busy: isBusy },
    disabled: isBusy,
    activeOpacity: 0.8,
  } as const
  return (
    <View style={[s.row, look.row]} pointerEvents="box-none">
      <View style={s.start} {...DRAWN_ONLY}>{children}</View>
      {state.canEdit && (
        <TouchableOpacity
          {...button}
          testID="owner-edit"
          accessibilityLabel={`تعديل الإعلان: ${title}`}
          onPress={onEdit}
          hitSlop={look.editHitSlop}
          style={[s.edit, look.edit, isBusy && s.busy]}
        >
          <Ionicons name="pencil-outline" size={15} color={Colors.primaryStrong} />
          <CardText style={[s.editWord, look.editWord]}>تعديل</CardText>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        {...button}
        testID="owner-menu"
        accessibilityLabel={`خيارات الإعلان: ${title}`}
        onPress={onMenu}
        hitSlop={look.menuHitSlop}
        style={[s.menu, look.menu]}
      >
        {isBusy ? (
          <ActivityIndicator testID="owner-busy" size="small" color={Colors.cardIconStrong} />
        ) : (
          <Ionicons name="ellipsis-horizontal" size={18} color={Colors.cardIconStrong} />
        )}
      </TouchableOpacity>
    </View>
  )
}

/** Why the admins hid the listing, in their words. */
export function OwnerHiddenReason({ reason, size }: { reason: string; size: OwnerCardSize }) {
  const isLarge = size === 'large'
  return (
    <View testID="owner-hidden-reason" style={[s.reason, isLarge ? s.reasonOnLarge : s.reasonOnRow]} {...DRAWN_ONLY}>
      <CardText style={isLarge ? s.reasonWordsOnLarge : s.reasonWordsOnRow} numberOfLines={isLarge ? 3 : 1}>
        {`السبب: ${reason}`}
      </CardText>
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowOnLarge: {
    gap: 8,
  },
  rowOnRow: {
    ...rowCardLayout.lastRowLine,
    gap: 6,
  },
  start: {
    flex: 1,
  },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  editOnLarge: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 14,
    gap: 6,
  },
  editOnRow: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 11,
    gap: 5,
  },
  editWord: {
    color: Colors.primaryStrong,
  },
  editWordOnLarge: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 12.5,
    lineHeight: 20,
  },
  editWordOnRow: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 12,
    lineHeight: 19,
  },
  menu: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
  menuOnLarge: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  menuOnRow: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  busy: {
    opacity: 0.5,
  },
  reason: {
    borderRadius: 12,
    backgroundColor: Colors.cardNoteSurface,
  },
  reasonOnLarge: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  reasonOnRow: {
    marginTop: 10,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  reasonWordsOnLarge: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.cardNoteText,
  },
  reasonWordsOnRow: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 16,
    color: Colors.cardNoteText,
  },
})

/** Each button is pressed 44 high and wide or more, however small it is drawn, and never over its neighbour. */
const LOOKS = {
  large: {
    row: s.rowOnLarge,
    edit: s.editOnLarge,
    editWord: s.editWordOnLarge,
    menu: s.menuOnLarge,
    editHitSlop: { top: 4, bottom: 4 },
    menuHitSlop: 4,
  },
  row: {
    row: s.rowOnRow,
    edit: s.editOnRow,
    editWord: s.editWordOnRow,
    menu: s.menuOnRow,
    editHitSlop: { top: 6, bottom: 6 },
    menuHitSlop: 6,
  },
} as const
