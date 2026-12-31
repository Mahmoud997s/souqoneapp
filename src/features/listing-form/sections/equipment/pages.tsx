import { AddPage } from '../../pages/AddPage'
import { DraftRoute } from '../../pages/DraftRoute'
import { EditPage } from '../../pages/EditPage'
import { EQUIPMENT_SECTION } from './section'

export const EquipmentAddPage = () => <AddPage section={EQUIPMENT_SECTION} />
export const EquipmentEditPage = () => <EditPage section={EQUIPMENT_SECTION} />
export const EquipmentDraftPage = () => <DraftRoute section={EQUIPMENT_SECTION} />
