import type { SelectOption } from '../../../../components/ui/SearchableSelectModal'
import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import { useFormValue, useSetValues } from '../../form/context'
import { catalogLead as lead, catalogList as listOf, type CatalogEntry as Entry } from '../../ui/brandCatalog'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'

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
