import { AddPage } from '../../pages/AddPage'
import { DraftRoute } from '../../pages/DraftRoute'
import { EditPage } from '../../pages/EditPage'
import { BUS_SECTION } from './section'

export const BusAddPage = () => <AddPage section={BUS_SECTION} />
export const BusEditPage = () => <EditPage section={BUS_SECTION} />
export const BusDraftPage = () => <DraftRoute section={BUS_SECTION} />
