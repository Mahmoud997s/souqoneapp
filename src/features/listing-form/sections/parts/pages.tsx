import { AddPage } from '../../pages/AddPage'
import { DraftRoute } from '../../pages/DraftRoute'
import { EditPage } from '../../pages/EditPage'
import { PART_SECTION } from './section'

export const PartAddPage = () => <AddPage section={PART_SECTION} />
export const PartEditPage = () => <EditPage section={PART_SECTION} />
export const PartDraftPage = () => <DraftRoute section={PART_SECTION} />
