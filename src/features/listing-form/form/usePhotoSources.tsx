import { useRef, useState } from 'react'
import { Platform } from 'react-native'
import { PickSheet, type PickItem } from '../../../components/ui/PickSheet'
import { cameraPermissionAdapter, mediaLibraryAdapter } from '../../../utils/requestPermission'
import { useAddPhotos, usePickPhotos, withCamera } from './usePickPhotos'

type SourceId = 'library' | 'camera'

const SOURCES: PickItem[] = [
  { id: 'library', label: 'من المعرض', icon: 'image' },
  { id: 'camera', label: 'صوّر بالكاميرا', icon: 'cam' },
]

const LIBRARY = {
  ...mediaLibraryAdapter,
  deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور الإعلان',
  blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور الإعلان',
}

/** Offers the library or the camera for a listing's photos. `room` is how many more fit. */
export function usePhotoSources(room: number) {
  const add = useAddPhotos()
  const library = usePickPhotos(LIBRARY, add)
  const camera = usePickPhotos(cameraPermissionAdapter, add, withCamera)
  const [isAsking, setAsking] = useState(false)
  const pick = (source: SourceId) => void (source === 'camera' ? camera.pick() : library.pick(room))

  // iOS can't open the library or the camera while the sheet's window is still going.
  const waiting = useRef<SourceId | null>(null)
  const choose = (source: SourceId) => {
    if (Platform.OS === 'ios') waiting.current = source
    else pick(source)
  }
  const openWaiting = () => {
    const source = waiting.current
    waiting.current = null
    if (source) pick(source)
  }

  const sheet = (
    <PickSheet
      testID="photo-source"
      isOpen={isAsking}
      title="إضافة صور"
      items={SOURCES}
      onClose={() => setAsking(false)}
      onPick={(source) => choose(source as SourceId)}
      onDismissed={openWaiting}
    />
  )
  return { isPicking: library.isPicking || camera.isPicking, ask: () => setAsking(true), sheet }
}
