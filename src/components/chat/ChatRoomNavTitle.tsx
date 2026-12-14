import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'
import * as Haptics from 'expo-haptics'
import { Colors } from '../../constants/colors'
import { BrandHeaderTokens, TopBarTokens } from '../../constants/topBarTokens'
import { BrandHeaderTitle } from '../navigation/BrandHeader'

export interface ChatRoomNavTitleProps {
  displayName: string
  avatarUri?: string | null
  isOnline?: boolean
  isTyping?: boolean
  onPress?: () => void
  testID?: string
}

const AVATAR = TopBarTokens.buttonSize

/** The chat room's title on the brand bar: the other person's photo, name and status, in the header's white title. */
export const ChatRoomNavTitle: React.FC<ChatRoomNavTitleProps> = ({
  displayName,
  avatarUri,
  isOnline = false,
  isTyping = false,
  onPress,
  testID = 'chat-room-nav-title',
}) => {
  const initialLetter = displayName ? displayName.trim().charAt(0) : 'م'
  const statusText = isTyping ? 'يكتب الآن' : isOnline ? 'متصل الآن' : null

  const handlePress = () => {
    if (!onPress) return
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress()
  }

  return (
    <TouchableOpacity
      testID={testID}
      style={s.container}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
      onPress={handlePress}
      hitSlop={TopBarTokens.buttonHitSlop}
      accessibilityRole="button"
      accessibilityLabel={displayName}
    >
      <View style={s.avatar} testID={`${testID}-avatar`}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={s.avatarImg} contentFit="cover" transition={150} />
        ) : (
          <Text style={s.avatarInitial}>{initialLetter}</Text>
        )}
      </View>

      <View style={s.textCol}>
        <BrandHeaderTitle
          title={displayName}
          subtitle={statusText}
          titleTestID={`${testID}-name`}
          subtitleTestID={`${testID}-status`}
        />
      </View>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: Colors.slateSubtleBg,
    borderWidth: BrandHeaderTokens.logoBorderWidth,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: AVATAR,
    height: AVATAR,
  },
  avatarInitial: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: 20,
    color: Colors.slateDark,
    writingDirection: 'rtl',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
})
