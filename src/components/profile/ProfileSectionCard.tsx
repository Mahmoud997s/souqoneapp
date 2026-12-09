import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { MenuItem } from '../../types/profile.types'
import { Colors } from '../../constants/colors'

interface ProfileSectionCardProps {
  title: string
  items: MenuItem[]
}

const softShadow = Platform.select({
  ios: {
    shadowColor: Colors.slateHeading,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  android: { elevation: 1.5 },
})

export function ProfileSectionCard({ title, items }: ProfileSectionCardProps) {
  return (
    <View style={s.sectionWrap}>
      <Text style={s.sectionHeaderTitle}>{title}</Text>
      <View style={s.cardGroup}>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          if (item.isSkeleton) {
            return (
              <View
                key={`skeleton-${idx}`}
                style={s.optionRow}
                testID="profile-menu-skeleton-row"
                accessibilityRole="progressbar"
              >
                <View style={s.optionRight}>
                  <View style={[s.optionIconWrap, s.skeletonBox]} />
                  <View style={s.optionTextWrap}>
                    <View style={s.skeletonTitle} />
                    <View style={s.skeletonSubTitle} />
                  </View>
                </View>
                {!isLast && <View style={s.optionDivider} />}
              </View>
            )
          }
          const handlePress = () => {
            if (item.onPress) {
              item.onPress()
            } else if (item.route) {
              router.push(item.route as any)
            }
          }

          const iconFg = item.iconColor || Colors.slateBody

          return (
            <TouchableOpacity
              key={item.title}
              style={s.optionRow}
              activeOpacity={0.6}
              onPress={handlePress}
            >
              <View style={s.optionRight}>
                <View style={s.optionIconWrap}>
                  <Ionicons name={item.icon as any} size={18} color={iconFg} />
                </View>
                <View style={s.optionTextWrap}>
                  <Text style={s.optionTitle} numberOfLines={1}>{item.title}</Text>
                  {item.subTitle ? (
                    <Text style={s.optionSubTitle} numberOfLines={1}>{item.subTitle}</Text>
                  ) : null}
                </View>
              </View>

              <View style={s.optionLeft}>
                {item.badge !== undefined && item.badge !== null && item.badge !== 0 ? (
                  <View style={s.badgePill}>
                    <Text style={s.badgeText}>{item.badge}</Text>
                  </View>
                ) : null}
                <Ionicons name="chevron-back" size={15} color={Colors.slateMuted} />
              </View>

              {!isLast && <View style={s.optionDivider} />}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  /* Section Styles */
  sectionWrap: {
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.slateText,
    marginBottom: 7,
    paddingHorizontal: 4,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...softShadow,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
    alignItems: 'flex-start',
  },
  optionTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.slateDark,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  optionSubTitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.slateMuted,
    marginTop: 1,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    minWidth: 28,
    alignItems: 'center',
    backgroundColor: Colors.slateSubtleBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
  },
  badgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.slateBody,
  },
  optionDivider: {
    position: 'absolute',
    bottom: 0,
    end: 14,
    start: 60,
    height: 1,
    backgroundColor: Colors.slateSubtleBg,
  },
  skeletonBox: {
    backgroundColor: Colors.slateSubtleBg,
  },
  skeletonTitle: {
    width: 140,
    height: 14,
    borderRadius: 6,
    backgroundColor: Colors.slateSubtleBg,
    marginBottom: 5,
  },
  skeletonSubTitle: {
    width: 100,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.slateSubtleBg,
  },
})
