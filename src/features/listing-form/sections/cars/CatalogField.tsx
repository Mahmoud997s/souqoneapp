import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import type { SelectOption } from '../../../../components/ui/SearchableSelectModal'
import { getBrandLogo } from '../../../../constants/brandLogos'
import { Colors } from '../../../../constants/colors'
import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import { useFormValue, useSetValues } from '../../form/context'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'

interface Entry {
  id: string
  name: string
  nameAr?: string | null
  slug?: string
}

interface Query {
  data?: Entry[]
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

const toOption = (entry: Entry): SelectOption => ({
  id: entry.id,
  label: entry.nameAr || entry.name,
  image: (entry.slug && getBrandLogo(entry.slug)) || undefined,
  entry,
})

const listOf = ({ data, isError, isFetching, refetch }: Query) => ({
  options: (data ?? []).map(toOption),
  isError,
  isFetching,
  refetch,
})

const lead = (option: SelectOption | undefined) =>
  option?.image ? (
    <Image source={option.image} style={{ width: 30, height: 26 }} contentFit="contain" />
  ) : (
    <Ionicons name="car-sport-outline" size={20} color={Colors.primaryStrong} />
  )

/** What choosing at one level writes; the levels under it are chosen again. */
const CHOOSE = {
  brand: (e: Entry) => ({ brandId: e.id, make: e.nameAr || e.name, carModelId: '', model: '', carTrimId: '', trim: '' }),
  model: (e: Entry) => ({ carModelId: e.id, model: e.name, carTrimId: '', trim: '' }),
  trim: (e: Entry) => ({ carTrimId: e.id, trim: e.name }),
}

export function CatalogField() {
  const brandId = useFormValue<string>('brandId')
  const carModelId = useFormValue<string>('carModelId')
  const carTrimId = useFormValue<string>('carTrimId')
  const setValues = useSetValues()
  const brands = useBrands()
  const models = useCarModels(brandId)
  const trims = useCarTrims(carModelId)
  const choose = (level: keyof typeof CHOOSE) => (option: SelectOption) => setValues(CHOOSE[level](option.entry as Entry))

  const levels: CatalogLevel[] = [
    { key: 'brand', label: 'الماركة *', title: 'اختر الماركة', columns: 3, list: listOf(brands), chosen: brandId, lead, onChoose: choose('brand') },
    {
      key: 'model',
      label: 'الموديل *',
      title: 'اختر الموديل',
      list: listOf(models),
      chosen: carModelId,
      lead,
      waitingFor: brandId ? undefined : 'اختر الماركة أولاً',
      onChoose: choose('model'),
    },
    {
      key: 'trim',
      label: 'الفئة',
      title: 'اختر الفئة',
      list: listOf(trims),
      chosen: carTrimId,
      lead,
      waitingFor: carModelId ? undefined : 'اختر الموديل أولاً',
      onChoose: choose('trim'),
    },
  ]

  return <CatalogRows levels={levels} errorNames={['brandId', 'carModelId']} />
}
