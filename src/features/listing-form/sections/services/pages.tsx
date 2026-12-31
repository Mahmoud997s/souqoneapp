import { AddPage } from '../../pages/AddPage'
import { DraftRoute } from '../../pages/DraftRoute'
import { EditPage } from '../../pages/EditPage'
import { SERVICE_SECTION } from './section'

export const ServiceAddPage = () => <AddPage section={SERVICE_SECTION} />
export const ServiceEditPage = () => <EditPage section={SERVICE_SECTION} />
export const ServiceDraftPage = () => <DraftRoute section={SERVICE_SECTION} />
