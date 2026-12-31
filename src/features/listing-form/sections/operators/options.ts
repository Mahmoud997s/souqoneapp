import { OPERATOR_ROLES } from '../../../../constants/operators'
import type { Choice } from '../../form/types'

/** Stands for a missing picture of the owner. */
export const OPERATOR_ART: number = require('../../../../../assets/images/browse/equipment-loader.webp')

export const ROLE_CHOICES: Choice[] = OPERATOR_ROLES.map(({ id, title, desc, icon }) => ({
  value: id,
  label: title,
  hint: desc,
  icon,
}))
export { CATEGORY_CHOICES as EQUIPMENT_CHOICES } from '../equipment/options'
