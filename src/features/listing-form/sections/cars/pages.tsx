import { AddPage } from '../../pages/AddPage'
import { DraftRoute } from '../../pages/DraftRoute'
import { EditPage } from '../../pages/EditPage'
import { CAR_SECTION } from './section'

export const CarAddPage = () => <AddPage section={CAR_SECTION} />
export const CarEditPage = () => <EditPage section={CAR_SECTION} />
export const CarDraftPage = () => <DraftRoute section={CAR_SECTION} />
