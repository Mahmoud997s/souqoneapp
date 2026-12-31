import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { GovernorateWilayaSelect } from '../../../components/ui/GovernorateWilayaSelect'
import { MapLocationPicker } from '../../../components/ui/MapLocationPicker'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { MapPreview } from '../ui/MapPreview'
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
  return [
    { label: 'الموقع', value: placeText(values) },
    { label: 'على الخريطة', value: latitude != null && longitude != null ? 'محدد' : 'غير محدد' },
  ]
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
      <MapPreview isSet={isSet} onPress={() => setOpen(true)} />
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
  field: { gap: 14 },
  clear: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  clearWord: { ...Typography.small.bold, color: Colors.error },
})
