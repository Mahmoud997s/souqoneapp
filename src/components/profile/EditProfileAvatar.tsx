import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Gradients } from '../../constants/gradients'
import { Typography } from '../../constants/typography'

interface EditProfileAvatarProps {
  displayAvatar: string | null
  onPress: () => void
  /** The profile's look: larger, the name's first letter while there is no picture, and no line under it. */
  letter?: string
}

export function EditProfileAvatar({ displayAvatar, onPress, letter }: EditProfileAvatarProps) {
  const isProfile = letter !== undefined
  return (
    <View style={[s.avatarSection, isProfile && s.avatarSectionPlain]}>
      <TouchableOpacity
        style={s.avatarWrap}
        activeOpacity={0.85}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="تغيير الصورة الشخصية"
      >
        {displayAvatar ? (
          <Image source={{ uri: displayAvatar }} style={[s.avatar, isProfile && s.avatarLarge]} contentFit="cover" />
        ) : isProfile ? (
          <View style={[s.avatar, s.avatarLarge, s.avatarFallback, s.avatarLetter]}>
            <Text style={s.letter}>{letter}</Text>
          </View>
        ) : (
          <LinearGradient
            colors={Gradients.hero}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[s.avatar, s.avatarFallback]}
          >
            <View style={s.avatarGlassShimmer} />
            <Ionicons name="person" size={30} color={Colors.whiteAlpha85} />
          </LinearGradient>
        )}
        <View style={[s.cameraBadge, isProfile ? s.cameraAtEnd : s.cameraAtStart]}>
          <Ionicons name="camera" size={13} color={Colors.white} />
        </View>
      </TouchableOpacity>
      {isProfile ? null : <Text style={s.avatarHint}>تغيير الصورة الشخصية</Text>}
    </View>
  )
}

const s = StyleSheet.create({
  avatarSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  avatarSectionPlain: {
    marginVertical: 0,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2.5,
    borderColor: Colors.slateBorder,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
  },
  avatarLetter: {
    backgroundColor: Colors.cardMintSurface,
  },
  letter: {
    ...Typography.headline.heavy,
    color: Colors.primaryStrong,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarGlassShimmer: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height: '50%',
    backgroundColor: Colors.whiteAlpha08,
    borderTopStartRadius: 40,
    borderTopEndRadius: 40,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: Colors.primaryDark,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
    zIndex: 5,
  },
  cameraAtStart: {
    start: 0,
  },
  cameraAtEnd: {
    end: 0,
  },
  avatarHint: {
    ...Typography.label.bold,
    color: Colors.slateText,
    marginTop: 8,
  },
})
