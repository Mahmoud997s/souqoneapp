import { StyleSheet, View } from 'react-native'
import { Spacing } from '../../../../constants/spacing'
import { useBrands, useModelsOfBrands } from '../../../../hooks/useCars'
import { toggled } from '../../../../utils/formValues'
import { ALL_MAKES_ID, ALL_MAKES_LABEL, resolveMakeLabel } from '../../../../utils/partMakes'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import { choiceLabel, joined } from '../../form/summaries'
import type { FormValues, SpecRow } from '../../form/types'
import { catalogLead, catalogList, type CatalogEntry } from '../../ui/brandCatalog'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'
import { Chips } from '../../ui/Chips'
import { FieldShell } from '../../ui/FieldShell'
import { SwitchRow } from '../../ui/SwitchRow'
import { Tiles } from '../../ui/Tiles'
import { VEHICLE_CHOICES } from './options'
import { fitsCars, partValues } from './values'

/** The names a buyer reads for the chosen brands. */
export const makeNames = (makes: readonly string[] = []) => makes.map((make) => resolveMakeLabel(make) ?? make)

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
  const toggle = (type: string) => {
    const next = toggled(types, type)
    // Brands and models speak of cars only, so they leave with them.
    const leftCars = type === 'CAR' && types.includes('CAR')
    setValues({ compatibleVehicleTypes: next, ...(leftCars ? { compatibleMakes: [], compatibleModels: [] } : {}) })
  }

  return (
    <View style={s.field}>
      <FieldShell name="compatibleVehicleTypes" label="نوع المركبة" error={error}>
        <Tiles name="compatibleVehicleTypes" options={VEHICLE_CHOICES} value={types} onSelect={toggle} columns={3} />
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
        icon="apps-outline"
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

const nameOf = (entry: CatalogEntry) => entry.name

function CarCatalog() {
  const makes = useList('compatibleMakes')
  const models = useList('compatibleModels')
  const setValues = useSetValues()
  const catalog = useCarCatalog(makes)
  const modelList = catalogList(catalog.models, nameOf)
  // A model written by hand is not in the list, so choosing from the list keeps it.
  const written = models.filter((model) => !modelList.options.some((option) => option.id === model))

  const levels: CatalogLevel[] = [
    {
      key: 'makes',
      label: 'الماركات',
      title: 'اختر الماركات المتوافقة',
      list: catalogList(catalog.brands, nameOf),
      chosen: makes,
      lead: catalogLead,
      onConfirm: (names) => setValues({ compatibleMakes: names, compatibleModels: [] }),
    },
    {
      key: 'models',
      label: 'الموديلات',
      title: 'اختر الموديلات المتوافقة',
      list: modelList,
      chosen: models,
      lead: catalogLead,
      waitingFor: makes.length > 0 ? undefined : 'اختر الماركة أولاً',
      onConfirm: (names) => setValues({ compatibleModels: [...new Set([...names, ...written])] }),
    },
  ]

  return (
    <>
      <CatalogRows levels={levels} errorNames={['compatibleMakes', 'compatibleModels']} />
      {makes.length > 0 ? (
        <Chips
          name="compatibleModels"
          options={[]}
          values={models}
          onChange={(next) => setValues({ compatibleModels: next })}
          addPlaceholder="إضافة موديل يدوي..."
        />
      ) : null}
    </>
  )
}

const s = StyleSheet.create({ field: { gap: Spacing.space3 } })
