import { StyleSheet, View } from 'react-native'
import { Spacing } from '../../../../constants/spacing'
import { useBrands, useModelsOfBrands } from '../../../../hooks/useCars'
import { toggled } from '../../../../utils/formValues'
import { ALL_MAKES_ID, ALL_MAKES_LABEL } from '../../../../utils/partMakes'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { choiceLabel, joined } from '../../form/summaries'
import type { FormValues, SpecRow } from '../../form/types'
import { AddRow } from '../../ui/AddRow'
import { catalogList, type CatalogEntry } from '../../ui/brandCatalog'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'
import { Chips } from '../../ui/Chips'
import { FieldShell } from '../../ui/FieldShell'
import { SwitchRow } from '../../ui/SwitchRow'
import { makeNames } from './makes'
import { VEHICLE_CHOICES } from './options'
import { fitsCars, partValues } from './values'

export function fitRows(values: FormValues): SpecRow[] {
  const { compatibleVehicleTypes = [], compatibleMakes, compatibleModels = [] } = partValues(values)
  return [
    { label: 'نوع المركبة', value: joined(...compatibleVehicleTypes.map((type) => choiceLabel(VEHICLE_CHOICES, type))) },
    { label: 'الماركات', value: joined(...makeNames(compatibleMakes)) },
    { label: 'الموديلات', value: joined(...compatibleModels), isWide: true },
  ].filter((row) => row.value)
}

const useList = (name: string) => useFormValue<string[] | undefined>(name) ?? []

/** Which vehicles the part fits; cars also name their brands and models. */
export function CompatibilityField() {
  const types = useList('compatibleVehicleTypes')
  const error = useFieldError(['compatibleVehicleTypes'])
  const setValues = useSetValues()
  const change = (next: string[]) => {
    // Brands and models speak of cars only, so they leave with them.
    const leftCars = types.includes('CAR') && !next.includes('CAR')
    setValues({ compatibleVehicleTypes: next, ...(leftCars ? { compatibleMakes: [], compatibleModels: [] } : {}) })
  }

  return (
    <View style={s.field}>
      <FieldShell name="compatibleVehicleTypes" label="نوع المركبة" error={error}>
        <Chips name="compatibleVehicleTypes" options={VEHICLE_CHOICES} values={types} onChange={change} />
      </FieldShell>
      {fitsCars({ compatibleVehicleTypes: types }) ? <CarFit /> : null}
    </View>
  )
}

function CarFit() {
  const isAll = useList('compatibleMakes').includes(ALL_MAKES_ID)
  const setValues = useSetValues()

  return (
    <>
      <SwitchRow
        name="allMakes"
        title={ALL_MAKES_LABEL}
        hint="بدل اختيار ماركات بعينها"
        icon="car"
        value={isAll}
        onChange={(on) => setValues({ compatibleMakes: on ? [ALL_MAKES_ID] : [], compatibleModels: [] })}
      />
      {isAll ? null : <CarCatalog />}
    </>
  )
}

/** The brands of a saved ad are names; those the catalog knows open their models. */
function useCarCatalog(makes: readonly string[]) {
  const brands = useBrands()
  const brandIds = (brands.data ?? [])
    .filter((brand) => makes.some((make) => make === brand.id || make.toLowerCase() === brand.name.toLowerCase()))
    .map((brand) => brand.id)
  return { brands, models: useModelsOfBrands(brandIds) }
}

/** The form keeps a brand or model by the name the server's part ads carry. */
const nameOf = (entry: CatalogEntry) => entry.name

function CarCatalog() {
  const makes = useList('compatibleMakes')
  const models = useList('compatibleModels')
  const setValues = useSetValues()
  const catalog = useCarCatalog(makes)
  const modelList = catalogList(catalog.models, nameOf)
  // A model written by hand is listed with the rest, so that it shows as chosen and can be taken out.
  const written = models.filter((model) => !modelList.options.some((option) => option.id === model))
  const modelOptions = [...modelList.options, ...written.map((model) => ({ id: model, label: model }))]
  const write = (model: string) => {
    if (!models.includes(model)) setValues({ compatibleModels: [...models, model] })
  }

  const levels: CatalogLevel[] = [
    {
      key: 'makes',
      label: 'الماركات',
      title: 'الماركات المتوافقة',
      columns: 3,
      list: catalogList(catalog.brands, nameOf),
      chosen: makes,
      icon: 'car',
      // The models were chosen among the earlier brands.
      onChoose: (make) => setValues({ compatibleMakes: toggled(makes, make), compatibleModels: [] }),
    },
    {
      key: 'models',
      label: 'الموديلات',
      title: 'الموديلات المتوافقة',
      list: { ...modelList, options: modelOptions },
      chosen: models,
      icon: 'car',
      waitingFor: makes.length > 0 ? undefined : 'اختر الماركة أولاً',
      onChoose: (model) => setValues({ compatibleModels: toggled(models, model) }),
      addOwn: <AddRow name="compatibleModels" placeholder="موديلك مو موجود؟ اكتبه" maxLength={FORM_CONTRACT.parts.fields.compatibleModels.maxLength!} onAdd={write} />,
    },
  ]

  return <CatalogRows levels={levels} errorNames={['compatibleMakes', 'compatibleModels']} />
}

const s = StyleSheet.create({ field: { gap: Spacing.space3 } })
