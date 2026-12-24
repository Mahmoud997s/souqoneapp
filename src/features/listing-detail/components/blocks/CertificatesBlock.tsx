import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { ImageViewerModal } from '../../../../components/listing-detail/ImageViewerModal'
import { Colors } from '../../../../constants/colors'
import { Spacing } from '../../../../constants/spacing'
import type { Certificate } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

function Row({ certificate, onOpen }: { certificate: Certificate; onOpen: (imageUrl: string) => void }) {
  const { key, label, imageUrl } = certificate
  const words = (
    <Text style={s.label} numberOfLines={2}>
      {label}
    </Text>
  )
  if (!imageUrl) {
    return (
      <View style={s.row} testID={`detail-certificate-${key}`}>
        <Ionicons name="ribbon-outline" size={18} color={Colors.primaryStrong} />
        {words}
      </View>
    )
  }
  return (
    <Pressable
      testID={`detail-certificate-${key}`}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
      onPress={() => onOpen(imageUrl)}
      accessibilityRole="button"
      accessibilityLabel={`${label}، اضغط للمعاينة`}
    >
      <Image source={{ uri: imageUrl }} style={s.thumb} contentFit="cover" />
      {words}
      <Ionicons name="eye-outline" size={20} color={Colors.primaryStrong} />
    </Pressable>
  )
}

/** Licences and courses. An uploaded document opens over the page. */
export function CertificatesBlock({ certificates }: { certificates: readonly Certificate[] }) {
  const [openUrl, setOpenUrl] = useState<string | null>(null)
  return (
    <BlockCard testID="detail-certificates" title="الشهادات والرخص">
      {certificates.map((certificate) => (
        <Row key={certificate.key} certificate={certificate} onOpen={setOpenUrl} />
      ))}
      <ImageViewerModal
        visible={openUrl !== null}
        images={openUrl ? [{ id: openUrl, url: openUrl, order: 0, isPrimary: true }] : []}
        initialIndex={0}
        onClose={() => setOpenUrl(null)}
      />
    </BlockCard>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: Spacing.touch },
  pressed: { opacity: 0.7 },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: Colors.cardSoftSurface },
  label: { ...detailText.strong, flex: 1 },
})
