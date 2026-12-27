import contract from '../../../../constants/options/options-contract.json'
import { picturedOptions } from './optionLists'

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

/** The kinds of machines: what the equipment page is chosen by, and what an operator works on. */
export const MACHINE_TYPES = picturedOptions(contract.labels.equipmentType, TYPE_IMAGES)
