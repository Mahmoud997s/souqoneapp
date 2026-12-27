import { EQUIPMENT_MAKES } from '../../../../constants/equipmentMakes'
import { formatNumberWestern } from '../../../../utils/numberFormat'
import type { OptionLists } from '../../model/section'
import { logoOf } from '../shared/brandLogos'
import { MACHINE_TYPES } from '../shared/machineTypes'
import { optionsOf } from '../shared/optionLists'

/** What the form that adds a machine calls its conditions, as Omanis say it. */
const CONDITION_LABELS = {
  NEW: 'جديدة زيرو',
  LIKE_NEW: 'بحالة ممتازة (شبه جديدة)',
  USED: 'مستعملة بحالة جيدة',
  GOOD: 'مستعملة وتبغى صيانة بسيطة',
  FAIR: 'مستعملة بحالة متوسطة',
  POOR: 'للتصليح ولا قطع غيار',
}
const MOST_HOURS = [1000, 3000, 5000, 10_000]

const LISTS: OptionLists = {
  equipmentType: { options: MACHINE_TYPES },
  brand: {
    options: EQUIPMENT_MAKES.map(({ key, labelAr }) => ({ value: key, label: labelAr, picture: logoOf(key.toLowerCase()) })),
  },
  condition: { options: optionsOf(CONDITION_LABELS, Object.keys(CONDITION_LABELS)) },
  hours: { options: MOST_HOURS.map((hours) => ({ value: String(hours), label: `أقل من ${formatNumberWestern(hours)} ساعة` })) },
}

/** What each filter of the machines offers. All of it stands in the contract with the server. */
export const useEquipmentOptions = (): OptionLists => LISTS
