import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import { useFormValue, useSetValues } from '../../form/context'
import { catalogList, type CatalogEntry, type CatalogQuery } from '../../ui/brandCatalog'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'

/** What choosing at one level writes; the levels under it are chosen again. */
const CHOOSE = {
  brand: (e: CatalogEntry) => ({ brandId: e.id, make: e.nameAr || e.name, carModelId: '', model: '', carTrimId: '', trim: '' }),
  model: (e: CatalogEntry) => ({ carModelId: e.id, model: e.name, carTrimId: '', trim: '' }),
  trim: (e: CatalogEntry) => ({ carTrimId: e.id, trim: e.name }),
}

export function CatalogField() {
  const brandId = useFormValue<string>('brandId')
  const carModelId = useFormValue<string>('carModelId')
  const carTrimId = useFormValue<string>('carTrimId')
  const setValues = useSetValues()
  const brands = useBrands()
  const models = useCarModels(brandId)
  const trims = useCarTrims(carModelId)
  const choose = (level: keyof typeof CHOOSE, { data }: CatalogQuery) => (id: string) => {
    const entry = data?.find((item) => item.id === id)
    if (entry) setValues(CHOOSE[level](entry))
  }

  const levels: CatalogLevel[] = [
    { key: 'brand', label: 'الماركة *', title: 'اختر الماركة', columns: 3, list: catalogList(brands), chosen: brandId, icon: 'car', onChoose: choose('brand', brands) },
    {
      key: 'model',
      label: 'الموديل *',
      title: 'اختر الموديل',
      list: catalogList(models),
      chosen: carModelId,
      icon: 'car',
      waitingFor: brandId ? undefined : 'اختر الماركة أولاً',
      onChoose: choose('model', models),
    },
    {
      key: 'trim',
      label: 'الفئة',
      title: 'اختر الفئة',
      list: catalogList(trims),
      chosen: carTrimId,
      icon: 'spark',
      waitingFor: carModelId ? undefined : 'اختر الموديل أولاً',
      onChoose: choose('trim', trims),
    },
  ]

  return <CatalogRows levels={levels} errorNames={['brandId', 'carModelId']} />
}
