import { useState } from 'react'
import { Image } from 'expo-image'
import { FormIcon } from '../../../../components/ui/FormIcon'
import { PickSheet, type PickItem } from '../../../../components/ui/PickSheet'
import { RowPicker, type RowPickerItem } from '../../../../components/ui/RowPicker'
import { getBrandLogo } from '../../../../constants/brandLogos'
import { Colors } from '../../../../constants/colors'
import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import { FieldErrorText, FieldShell } from '../../ui/FieldShell'

type Level = 'brand' | 'model' | 'trim'

interface Entry {
  id: string
  name: string
  nameAr?: string | null
  slug?: string
}

interface LevelList {
  data?: Entry[]
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

interface LevelRow {
  level: Level
  label: string
  list: LevelList
  chosen: string
  isDisabled: boolean
  waitingFor: string
}

/** One level as a row; a list that could not be read is asked for again when its row is pressed. */
function toRow({ level, label, list, chosen, isDisabled, waitingFor }: LevelRow, open: (level: Level) => void): RowPickerItem {
  const entry = list.data?.find((item) => item.id === chosen)
  const logo = entry?.slug ? getBrandLogo(entry.slug) : null
  // A list still on its way would open as an empty one, which reads as "none exist".
  const isOnItsWay = list.isFetching && !list.data?.length
  return {
    testID: `pick-${level}`,
    label,
    value: entry ? entry.nameAr || entry.name : undefined,
    placeholder: isDisabled ? waitingFor : list.isError ? 'تعذر التحميل، اضغط للمحاولة' : 'اختر',
    lead: logo ? (
      <Image source={logo} style={{ width: 30, height: 26 }} contentFit="contain" />
    ) : (
      <FormIcon name={level === 'trim' ? 'spark' : 'car'} color={Colors.primaryStrong} />
    ),
    onPress: () => (list.isError ? void list.refetch() : open(level)),
    isDisabled: isDisabled || isOnItsWay,
    isLoading: !isDisabled && list.isFetching,
  }
}

const toItem = (entry: Entry): PickItem => ({
  id: entry.id,
  label: entry.nameAr || entry.name,
  image: (entry.slug && getBrandLogo(entry.slug)) || undefined,
})

/** What choosing at one level writes; the levels under it are chosen again. */
const CHOOSE: Record<Level, (entry: Entry) => object> = {
  brand: (e) => ({ brandId: e.id, make: e.nameAr || e.name, carModelId: '', model: '', carTrimId: '', trim: '' }),
  model: (e) => ({ carModelId: e.id, model: e.name, carTrimId: '', trim: '' }),
  trim: (e) => ({ carTrimId: e.id, trim: e.name }),
}

const TITLES: Record<Level, string> = { brand: 'اختر الماركة', model: 'اختر الموديل', trim: 'اختر الفئة' }

export function CatalogField() {
  const brandId = useFormValue<string>('brandId')
  const carModelId = useFormValue<string>('carModelId')
  const carTrimId = useFormValue<string>('carTrimId')
  const brandError = useFieldError(['brandId'])
  const modelError = useFieldError(['carModelId'])
  const setValues = useSetValues()
  const [open, setOpen] = useState<Level | null>(null)

  const lists: Record<Level, LevelList> = {
    brand: useBrands(),
    model: useCarModels(brandId),
    trim: useCarTrims(carModelId),
  }
  const rows = [
    toRow({ level: 'brand', label: 'الماركة *', list: lists.brand, chosen: brandId, isDisabled: false, waitingFor: '' }, setOpen),
    toRow({ level: 'model', label: 'الموديل *', list: lists.model, chosen: carModelId, isDisabled: !brandId, waitingFor: 'اختر الماركة أولاً' }, setOpen),
    toRow({ level: 'trim', label: 'الفئة', list: lists.trim, chosen: carTrimId, isDisabled: !carModelId, waitingFor: 'اختر الموديل أولاً' }, setOpen),
  ]
  const chosen: Record<Level, string> = { brand: brandId, model: carModelId, trim: carTrimId }

  return (
    <FieldShell name="catalog">
      <RowPicker rows={rows} hasError={Boolean(brandError || modelError)} />
      <FieldErrorText name="brandId" error={brandError} />
      <FieldErrorText name="carModelId" error={modelError} />
      <PickSheet
        testID="catalog"
        isOpen={open !== null}
        title={open ? TITLES[open] : ''}
        columns={open === 'brand' ? 3 : 1}
        items={open ? (lists[open].data ?? []).map(toItem) : []}
        selected={open ? chosen[open] : undefined}
        searchPlaceholder="ابحث هنا..."
        onClose={() => setOpen(null)}
        onPick={(id) => {
          const entry = open ? lists[open].data?.find((item) => item.id === id) : undefined
          if (open && entry) setValues(CHOOSE[open](entry))
        }}
      />
    </FieldShell>
  )
}
