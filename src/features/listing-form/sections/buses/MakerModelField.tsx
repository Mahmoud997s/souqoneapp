import { Ionicons } from '@expo/vector-icons'
import type { SelectOption } from '../../../../components/ui/SearchableSelectModal'
import { Colors } from '../../../../constants/colors'
import { useBusManufacturers, useBusModels } from '../../../../hooks/useBuses'
import { CUSTOM_CATALOG_ID } from '../../../../types/busForm.types'
import type { BusManufacturer, BusModel } from '../../../../types/bus.types'
import { useFormValue, useSetValues } from '../../form/context'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'
import { catalogId } from './values'

interface Query<Entry> {
  data?: Entry[]
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

/** The catalog's list, ending with "write it yourself". */
const listOf = <Entry extends BusManufacturer | BusModel>(query: Query<Entry>, custom: string) => ({
  options: [
    ...(query.data ?? []).map((entry) => ({ id: entry.id, label: entry.nameAr || entry.name, entry })),
    { id: CUSTOM_CATALOG_ID, label: custom },
  ],
  isError: query.isError,
  isFetching: query.isFetching,
  refetch: query.refetch,
})

const lead = () => <Ionicons name="bus-outline" size={20} color={Colors.primaryStrong} />

/** The maker and model from the catalog; a name it lacks is typed in the fields under these rows. */
export function MakerModelField() {
  const manufacturerId = useFormValue<string>('manufacturerId')
  const modelId = useFormValue<string>('modelId')
  const capacity = useFormValue<string>('capacity')
  const setValues = useSetValues()
  const makers = useBusManufacturers()
  const models = useBusModels(catalogId(manufacturerId) ?? '')

  const chooseMaker = ({ id, entry }: SelectOption) => {
    const maker = entry as BusManufacturer | undefined
    const make = maker ? maker.nameAr || maker.name : ''
    // A maker the catalog lacks has no models there either.
    setValues({ manufacturerId: id, make, modelId: maker ? '' : CUSTOM_CATALOG_ID, model: '' })
  }
  const chooseModel = ({ id, entry }: SelectOption) => {
    const model = entry as BusModel | undefined
    const seats = model?.capacity && !capacity ? { capacity: String(model.capacity) } : {}
    setValues({ modelId: id, model: model ? model.nameAr || model.name : '', ...seats })
  }

  const levels: CatalogLevel[] = [
    { key: 'maker', label: 'الماركة *', title: 'اختر الماركة', list: listOf(makers, 'ماركة أخرى (اكتبها)'), chosen: manufacturerId, lead, onChoose: chooseMaker },
  ]
  if (manufacturerId !== CUSTOM_CATALOG_ID) {
    levels.push({
      key: 'model',
      label: 'الموديل *',
      title: 'اختر الموديل',
      list: listOf(models, 'موديل آخر (اكتبه)'),
      chosen: modelId,
      lead,
      waitingFor: manufacturerId ? undefined : 'اختر الماركة أولاً',
      onChoose: chooseModel,
    })
  }

  return <CatalogRows levels={levels} errorNames={manufacturerId === CUSTOM_CATALOG_ID ? [] : ['make', 'model']} />
}
