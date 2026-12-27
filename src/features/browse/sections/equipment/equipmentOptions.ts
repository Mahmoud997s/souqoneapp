import { EQUIPMENT_MAKES } from '../../../../constants/equipmentMakes'
import contract from '../../../../constants/options/options-contract.json'
import { formatNumberWestern } from '../../../../utils/numberFormat'
import type { OptionLists } from '../../model/section'
import { logoOf } from '../shared/brandLogos'
import { optionsOf, picturedOptions } from '../shared/optionLists'

/** In the order of the drawing. */
const TYPE_IMAGES = {
  EXCAVATOR: require('../../../../../assets/images/browse/equipment-excavator.webp'),
  LOADER: require('../../../../../assets/images/browse/equipment-loader.webp'),
  BULLDOZER: require('../../../../../assets/images/browse/equipment-bulldozer.webp'),
  CRANE: require('../../../../../assets/images/browse/equipment-crane.webp'),
  FORKLIFT: require('../../../../../assets/images/browse/equipment-forklift.webp'),
  CONCRETE_MIXER: require('../../../../../assets/images/browse/equipment-concrete-mixer.webp'),
  GENERATOR: require('../../../../../assets/images/browse/equipment-generator.webp'),
  COMPRESSOR: require('../../../../../assets/images/browse/equipment-compressor.webp'),
  SCAFFOLDING: require('../../../../../assets/images/browse/equipment-scaffolding.webp'),
  WELDING_MACHINE: require('../../../../../assets/images/browse/equipment-welding-machine.webp'),
  TRUCK: require('../../../../../assets/images/browse/equipment-truck.webp'),
  DUMP_TRUCK: require('../../../../../assets/images/browse/equipment-dump-truck.webp'),
  WATER_TANKER: require('../../../../../assets/images/browse/equipment-water-tanker.webp'),
  LIGHT_EQUIPMENT: require('../../../../../assets/images/browse/equipment-light.webp'),
  OTHER_EQUIPMENT: require('../../../../../assets/images/browse/equipment-other.webp'),
}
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
  equipmentType: { options: picturedOptions(contract.labels.equipmentType, TYPE_IMAGES) },
  brand: {
    options: EQUIPMENT_MAKES.map(({ key, labelAr }) => ({ value: key, label: labelAr, picture: logoOf(key.toLowerCase()) })),
  },
  condition: { options: optionsOf(CONDITION_LABELS, Object.keys(CONDITION_LABELS)) },
  hours: { options: MOST_HOURS.map((hours) => ({ value: String(hours), label: `أقل من ${formatNumberWestern(hours)} ساعة` })) },
}

/** What each filter of the machines offers. All of it stands in the contract with the server. */
export const useEquipmentOptions = (): OptionLists => LISTS
