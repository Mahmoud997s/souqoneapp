import { EquipmentType, OperatorType } from '../types/equipment.types'
import { EQUIPMENT_CARD_CONDITION_LABELS } from '../constants/equipment'
import contract from '../constants/options/options-contract.json'
import { labelOrValue } from './labelOrValue'

export const EQUIPMENT_TYPES: Record<EquipmentType, { label: string; icon: string }> = {
  EXCAVATOR: { label: 'حفار', icon: 'excavator' },
  CRANE: { label: 'رافعة', icon: 'crane' },
  LOADER: { label: 'لودر', icon: 'loader' },
  BULLDOZER: { label: 'جرافة', icon: 'bulldozer' },
  FORKLIFT: { label: 'رافعة شوكية', icon: 'forklift' },
  CONCRETE_MIXER: { label: 'خلاطة خرسانة', icon: 'concrete-mixer' },
  GENERATOR: { label: 'مولد كهرباء', icon: 'generator' },
  COMPRESSOR: { label: 'ضاغط هواء', icon: 'compressor' },
  SCAFFOLDING: { label: 'سقالات', icon: 'scaffolding' },
  WELDING_MACHINE: { label: 'ماكينة لحام', icon: 'welding' },
  TRUCK: { label: 'شاحنة', icon: 'truck' },
  DUMP_TRUCK: { label: 'شاحنة تفريغ', icon: 'dump-truck' },
  WATER_TANKER: { label: 'صهريج مياه', icon: 'water-tanker' },
  LIGHT_EQUIPMENT: { label: 'معدات خفيفة', icon: 'light-equipment' },
  OTHER_EQUIPMENT: { label: 'معدات أخرى', icon: 'other' },
}

const contractOperatorLabels: Record<string, string> = contract.labels.operatorType

export const OPERATOR_TYPES: Record<OperatorType, { label: string }> = {
  DRIVER: { label: contractOperatorLabels.DRIVER },
  OPERATOR: { label: contractOperatorLabels.OPERATOR },
  TECHNICIAN: { label: contractOperatorLabels.TECHNICIAN },
  MAINTENANCE: { label: contractOperatorLabels.MAINTENANCE },
}

export const getEquipmentTypeLabel = (type?: string | null): string => {
  if (!type) return 'غير محدد'
  return EQUIPMENT_TYPES[type as EquipmentType]?.label || type
}

/** The names of the machines a profile lists, each once. */
export const equipmentTypeLabels = (types: readonly string[]): string[] => [...new Set(types.map(getEquipmentTypeLabel))]

export const getOperatorTypeLabel = (type?: string | null): string => {
  if (!type) return 'غير محدد'
  return OPERATOR_TYPES[type as OperatorType]?.label || type
}

export const getEquipmentConditionLabel = (condition?: string | null): string => {
  if (!condition) return 'غير محدد'
  return labelOrValue(EQUIPMENT_CARD_CONDITION_LABELS, condition)
}
