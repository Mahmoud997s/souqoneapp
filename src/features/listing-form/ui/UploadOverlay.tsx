import { Modal, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import Svg, { Circle } from 'react-native-svg'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'

export interface Upload {
  done: number
  total: number
  isEdit: boolean
}

const SIZE = 110
const STROKE = 10
const RADIUS = (SIZE - STROKE - 4) / 2
const AROUND = 2 * Math.PI * RADIUS

/** Stands over the form while the ad is sent: how far it has got, so the app is left open. */
export function UploadOverlay({ upload, photos }: { upload: Upload; photos: readonly string[] }) {
  const { done, total, isEdit } = upload
  // The last part of the ring is the ad's own request, after its photos.
  const part = done / (total + 1)
  const percent = Math.round(part * 100)
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={stay}>
      <View style={s.dim}>
        <View testID="upload-overlay" style={s.box} accessibilityViewIsModal>
          <View style={s.ring}>
            <Svg width={SIZE} height={SIZE} style={s.turned}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={Colors.cardMintSurface} strokeWidth={STROKE} />
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={Colors.primaryStrong}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={AROUND}
                strokeDashoffset={AROUND * (1 - part)}
              />
            </Svg>
            <Text style={s.percent}>{`${percent}%`}</Text>
          </View>
          <Text style={s.title}>{isEdit ? 'نحفظ تعديلاتك' : 'ننشر إعلانك'}</Text>
          <Text testID="upload-progress-text" style={s.words}>
            {done < total ? `نرفع الصور (${done} من ${total})` : 'نحفظ البيانات'}
          </Text>
          <View style={s.strip}>
            {photos.slice(0, 5).map((uri, index) => (
              <View key={`${uri}-${index}`} style={s.thumb}>
                <Image source={{ uri }} style={s.photo} contentFit="cover" />
                <View style={s.veil}>
                  {index < done ? <FormIcon name="check" stroke={3} color={Colors.white} /> : <Text style={s.waiting}>…</Text>}
                </View>
              </View>
            ))}
          </View>
          <Text style={s.stayWords}>لا تسكّر التطبيق</Text>
        </View>
      </View>
    </Modal>
  )
}

/** The back button leaves the upload alone. */
const stay = () => undefined

const s = StyleSheet.create({
  dim: { flex: 1, justifyContent: 'center', padding: 26, backgroundColor: Colors.formScrim },
  box: { alignItems: 'center', gap: Spacing.space2, padding: 22, borderRadius: 28, backgroundColor: Colors.surface },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  turned: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  percent: { ...Typography.large.heavy, color: Colors.primaryStrong },
  title: { ...Typography.heading.heavy, color: Colors.cardTitle, textAlign: 'center' },
  words: { ...FormTypography.choice.regular, color: Colors.cardSecondary, textAlign: 'center' },
  strip: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.space2 },
  thumb: { width: 54, height: 54, borderRadius: 14, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  veil: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.formPhotoVeil,
  },
  waiting: { ...Typography.tiny.heavy, color: Colors.white },
  stayWords: { ...Typography.small.regular, color: Colors.cardSecondary },
})
