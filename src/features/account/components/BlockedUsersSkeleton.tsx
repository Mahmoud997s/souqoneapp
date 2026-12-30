import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SkeletonPulse } from '../../../components/ui/SkeletonPulse'
import { Colors } from '../../../constants/colors'
import { BLOCKED_AVATAR, blockedRowFrame } from './blockedRowFrame'

const ROWS = [1, 2, 3]

export function BlockedUsersSkeleton() {
  return (
    <SkeletonPulse>
      <View testID="blocked-users-loading">
        {ROWS.map((row, index) => (
          <View key={row} style={[s.row, index === 0 && s.first, index === ROWS.length - 1 && s.last]}>
            <View style={[s.line, index > 0 && s.divided]}>
              <View style={s.avatar} />
              <View style={s.nameBox}>
                <View style={s.name} />
              </View>
              <View style={s.button} />
            </View>
          </View>
        ))}
      </View>
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  ...blockedRowFrame,
  avatar: { width: BLOCKED_AVATAR, height: BLOCKED_AVATAR, borderRadius: BLOCKED_AVATAR / 2, backgroundColor: Colors.slateBorder },
  nameBox: { flex: 1 },
  name: { width: '45%', height: 12, borderRadius: 6, backgroundColor: Colors.slateBorder },
  button: { width: 88, height: 32, borderRadius: 16, backgroundColor: Colors.slateBorder },
})
