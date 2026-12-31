import type { PickItem } from '../../../../components/ui/PickSheet'
import { getBrandLogo } from '../../../../constants/brandLogos'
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

const toItem = (entry: Entry): PickItem => ({
  id: entry.id,
  label: entry.nameAr || entry.name,
  image: (entry.slug && getBrandLogo(entry.slug)) || undefined,
})

const listOf = ({ data, isError, isFetching, refetch }: Query) => ({
  options: (data ?? []).map(toItem),
  isError,
  isFetching,
  refetch,
})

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
  const choose = (level: keyof typeof CHOOSE, { data }: Query) => (id: string) => {
    const entry = data?.find((item) => item.id === id)
    if (entry) setValues(CHOOSE[level](entry))
  }

  const levels: CatalogLevel[] = [
    { key: 'brand', label: 'الماركة *', title: 'اختر الماركة', columns: 3, list: listOf(brands), chosen: brandId, icon: 'car', onChoose: choose('brand', brands) },
    {
      key: 'model',
      label: 'الموديل *',
      title: 'اختر الموديل',
      list: listOf(models),
      chosen: carModelId,
      icon: 'car',
      waitingFor: brandId ? undefined : 'اختر الماركة أولاً',
      onChoose: choose('model', models),
    },
    {
      key: 'trim',
      label: 'الفئة',
      title: 'اختر الفئة',
      list: listOf(trims),
      chosen: carTrimId,
      icon: 'spark',
      waitingFor: carModelId ? undefined : 'اختر الموديل أولاً',
      onChoose: choose('trim', trims),
    },
  ]

  return <CatalogRows levels={levels} errorNames={['brandId', 'carModelId']} />
}
