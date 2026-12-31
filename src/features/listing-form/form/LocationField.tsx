import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GovernorateWilayaSelect } from '../../../components/ui/GovernorateWilayaSelect'
import { MapLocationPicker } from '../../../components/ui/MapLocationPicker'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { useFieldError, useFormValue, useSetValues } from './context'
import type { FormValues, SpecRow } from './types'

interface Place {
  governorateName?: string
  wilayaName?: string
  latitude?: number | null
  longitude?: number | null
}

/** "governorate، wilaya", or the one of them that is known. */
export const placeText = (values: FormValues) => {
  const { governorateName, wilayaName } = values as Place
  return [governorateName, wilayaName].filter(Boolean).join('، ')
}

export function locationRows(values: FormValues): SpecRow[] {
  const { latitude, longitude } = values as Place
  const rows = [{ label: 'على الخريطة', value: latitude != null && longitude != null ? 'محدد' : 'غير محدد' }]
  const place = placeText(values)
  return place ? [{ label: 'الموقع', value: place }, ...rows] : rows
}

/** The governorate and wilaya every ad asks for, and the point on the map it may add. */
export function LocationField({ mapTitle }: { mapTitle: string }) {
  const governorateId = useFormValue<number | null>('governorateId')
  const wilayaId = useFormValue<number | null>('wilayaId')
  const governorateName = useFormValue<string | undefined>('governorateName')
  const wilayaName = useFormValue<string | undefined>('wilayaName')
  const governorateError = useFieldError(['governorateId'])
  const wilayaError = useFieldError(['wilayaId'])
  const setValues = useSetValues()

  return (
    <View style={s.field}>
      <GovernorateWilayaSelect
        fieldStyle="rows"
        cityLabelText="الولاية"
        governorateId={governorateId}
        wilayaId={wilayaId}
        onLocationChange={(govId, wilId, govNameAr, wilNameAr) =>
          setValues({ governorateId: govId, wilayaId: wilId, governorateName: govNameAr, wilayaName: wilNameAr })
        }
        govError={governorateError}
        cityError={wilayaError}
        fallbackGovName={governorateName}
        fallbackCityName={wilayaName}
      />
      <MapPoint title={mapTitle} governorate={governorateName || governorateId} wilaya={wilayaName || wilayaId} />
    </View>
  )
}

interface MapPointProps {
  title: string
  governorate?: string | number | null
  wilaya?: string | number | null
}

function MapPoint({ title, governorate, wilaya }: MapPointProps) {
  const latitude = useFormValue<number | null>('latitude')
  const longitude = useFormValue<number | null>('longitude')
  const setValues = useSetValues()
  const [isOpen, setOpen] = useState(false)
  const isSet = latitude != null && longitude != null

  return (
    <View style={s.field}>
      <Pressable testID="open-map" accessibilityRole="button" onPress={() => setOpen(true)} style={s.map}>
        <Ionicons name={isSet ? 'location' : 'map-outline'} size={22} color={Colors.primaryStrong} />
        <Text style={s.word}>{isSet ? 'تعديل الموقع على الخريطة' : 'حدد على الخريطة (اختياري)'}</Text>
      </Pressable>
      {isSet ? (
        <Pressable testID="clear-map" accessibilityRole="button" onPress={() => setValues({ latitude: null, longitude: null })} style={s.clear}>
          <Text style={s.clearWord}>إلغاء الموقع على الخريطة</Text>
        </Pressable>
      ) : null}
      {isOpen ? (
        <MapLocationPicker
          isVisible
          title={title}
          onClose={() => setOpen(false)}
          initialLat={latitude ?? undefined}
          initialLng={longitude ?? undefined}
          governorate={governorate}
          wilaya={wilaya}
          onConfirm={(lat, lng) => {
            setValues({ latitude: lat, longitude: lng })
            setOpen(false)
          }}
        />
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  map: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.paleMint,
  },
  word: { ...Typography.body.heavy, color: Colors.primaryStrong },
  clear: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  clearWord: { ...Typography.small.bold, color: Colors.error },
})
