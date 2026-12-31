import { EQUIPMENT_TYPE_IMAGES } from '../../../../constants/equipmentImages'
import contract from '../../../../constants/options/options-contract.json'
import { picturedOptions } from './optionLists'

/** The kinds of machines: what the equipment page is chosen by, and what an operator works on. */
export const MACHINE_TYPES = picturedOptions(contract.labels.equipmentType, EQUIPMENT_TYPE_IMAGES)
