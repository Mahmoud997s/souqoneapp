import React from 'react'
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native'
import { BottomSheetModal, BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet'
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet'
import { Colors } from '../../constants/colors'
import { EMOJI_TEXT, Typography } from '../../constants/typography'

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏', '🎉', '😍']

interface Props {
  isVisible: boolean
  selectedMsgId: string | null
  onReact: (msgId: string, emoji: string) => void
  onDismiss: () => void
}

export function ReactionPicker({ isVisible, selectedMsgId, onReact, onDismiss }: Props) {
  const bottomSheetRef = React.useRef<BottomSheetModal>(null)

  React.useEffect(() => {
    if (isVisible) {
      bottomSheetRef.current?.present()
    } else {
      bottomSheetRef.current?.dismiss()
    }
  }, [isVisible])

  const renderBackdrop = React.useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.12}
      />
    ),
    []
  )

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      onDismiss={onDismiss}
      snapPoints={[200]}
      index={0}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={s.sheet}
    >
      <BottomSheetView style={s.container}>
        <Text style={s.title}>أضف تفاعل</Text>
        
        <View style={s.emojiGrid}>
          {EMOJIS.map((emoji) => (
            <TouchableOpacity
              key={emoji}
              style={s.emojiBtn}
              onPress={() => {
                if (selectedMsgId) {
                  onReact(selectedMsgId, emoji)
                }
                onDismiss()
              }}
            >
              <Text style={s.emoji}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  )
}

const s = StyleSheet.create({
  sheet: {
    backgroundColor: Colors.page,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    ...Typography.title.bold,
    color: Colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  emojiBtn: {
    width: '20%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emoji: EMOJI_TEXT,
})
