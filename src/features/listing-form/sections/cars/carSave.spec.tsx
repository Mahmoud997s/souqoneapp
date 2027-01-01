import React from 'react'
import { act, renderHook } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { listingsApi } from '../../../../api/listings'
import { uploadsApi } from '../../../../api/uploads'
import { EMPTY_CAR_FORM, useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import { draftTarget, editTarget, type SaveTarget } from '../../save/targets'
import { useSaveListing } from '../../save/useSaveListing'
import { CAR_SECTION, useCarEditStore } from './section'

jest.mock('expo-file-system', () => jest.requireActual('../../../../__tests__/helpers/phoneFiles').expoFileSystem)
jest.mock('../../../../api/listings', () => ({
  listingsApi: { create: jest.fn(), update: jest.fn(), getById: jest.fn() },
}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))

const create = listingsApi.create as jest.Mock
const update = listingsApi.update as jest.Mock
const single = uploadsApi.single as jest.Mock

const completeAd: Partial<CarFormData> = {
  title: 'تويوتا كامري 2020',
  description: 'وصف كامل للإعلان المعروض',
  dealType: 'SALE',
  year: '2020',
  brandId: 'brand-1',
  carModelId: 'model-1',
  condition: 'USED',
  mileage: '60000',
  fuelType: 'PETROL',
  bodyType: 'SEDAN',
  driveType: 'FWD',
  transmission: 'AUTOMATIC',
  exteriorColor: 'أبيض',
  price: '4500',
  governorateId: 1,
  wilayaId: 2,
}

const fill = (change: Partial<CarFormData>) =>
  useCarWizardStore.setState((state) => ({ formData: { ...state.formData, ...completeAd, ...change } }))

const uploadsAs = (...names: Array<string | Error>) =>
  names.forEach((name) =>
    single.mockImplementationOnce(() =>
      name instanceof Error ? Promise.reject(name) : Promise.resolve({ data: { url: `https://files/${name}` } }),
    ),
  )

async function saveHook(target: SaveTarget<CarFormData> = draftTarget(CAR_SECTION)) {
  const onSaved = jest.fn()
  const client = new QueryClient()
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = await renderHook(() => useSaveListing(CAR_SECTION, target, { onFieldErrors: jest.fn(), onSaved }), { wrapper })
  const save = () => act(() => hook.result.current.save())
  return { save, onSaved }
}

const photos = [{ uri: 'file://a.jpg' }, { uri: 'file://b.jpg' }]

describe('saving a car ad', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    single.mockReset()
    useCarEditStore.getState().close()
    useCarWizardStore.getState().resetForm()
    create.mockResolvedValue({ data: { id: 'car-1' } })
    update.mockResolvedValue({ data: {} })
  })

  it('publishes in one request with the photos in order, then clears the draft', async () => {
    fill({ images: photos })
    uploadsAs('a', 'b')
    const { save, onSaved } = await saveHook()

    await save()

    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0][0]).toMatchObject({ images: ['https://files/a', 'https://files/b'] })
    expect(create.mock.calls[0][0].operationId).toBeTruthy()
    expect(onSaved).toHaveBeenCalledWith({ listingId: 'car-1', isEdit: false })
    expect(useCarWizardStore.getState().formData.title).toBe('')
  })

  it('sends only the photo that failed on the next try', async () => {
    fill({ images: photos })
    uploadsAs('a', new Error('network'), 'b')
    const { save } = await saveHook()

    await save()
    expect(create).not.toHaveBeenCalled()
    await save()

    expect(single).toHaveBeenCalledTimes(3)
    expect(create.mock.calls[0][0].images).toEqual(['https://files/a', 'https://files/b'])
  })

  it('repeats a publish that lost its answer under the same id, without sending photos again', async () => {
    fill({ images: photos })
    uploadsAs('a', 'b')
    create.mockRejectedValueOnce(new Error('timeout'))
    const { save } = await saveHook()

    await save()
    await save()

    const [first, second] = create.mock.calls.map(([payload]) => payload)
    expect(second.operationId).toBe(first.operationId)
    expect(single).toHaveBeenCalledTimes(2)
  })

  it('sends the photos again when the server no longer takes one of their URLs', async () => {
    fill({ images: photos })
    uploadsAs('a', 'b', 'a2', 'b2')
    create.mockRejectedValueOnce({ response: { status: 400, data: { code: 'FILE_URL_NOT_ALLOWED' } } })
    const { save } = await saveHook()

    await save()
    await save()

    expect(create.mock.calls[1][0].images).toEqual(['https://files/a2', 'https://files/b2'])
  })

  const published = {
    version: 3,
    images: [{ uri: 'https://files/kept' }, { uri: 'https://files/second' }],
  }
  const openEdit = (change: Partial<CarFormData>) => {
    const opened = { ...EMPTY_CAR_FORM, ...completeAd, ...published } as CarFormData
    useCarEditStore.setState({ listingId: 'car-9', opened, formData: { ...opened, ...change } })
  }

  it.each([
    ['leaves them out when none changed', {}, undefined],
    [
      'sends the kept and the new when one is added',
      { images: [{ uri: 'https://files/kept' }, { uri: 'https://files/second' }, photos[0]] },
      ['https://files/kept', 'https://files/second', 'https://files/a'],
    ],
    ['sends what is left when one is removed', { images: [published.images[0]] }, ['https://files/kept']],
    [
      'sends the new order when only the cover changes',
      { images: [...published.images].reverse() },
      ['https://files/second', 'https://files/kept'],
    ],
  ])('saves an edit in one request: %s', async (_case, change, images) => {
    openEdit(change)
    uploadsAs('a')
    const { save, onSaved } = await saveHook(editTarget(CAR_SECTION))

    await save()

    expect(update).toHaveBeenCalledWith('car-9', expect.objectContaining({ version: 3 }))
    expect(update.mock.calls[0][1].images).toEqual(images)
    expect(update.mock.calls[0][1]).not.toHaveProperty('operationId')
    expect(update.mock.calls[0][1]).not.toHaveProperty('brandId')
    expect(onSaved).toHaveBeenCalledWith({ listingId: 'car-9', isEdit: true })
    expect(useCarEditStore.getState().opened).toBe(useCarEditStore.getState().formData)
  })

  it('empties on the server what the edit emptied', async () => {
    const opened = {
      ...EMPTY_CAR_FORM,
      ...completeAd,
      ...published,
      carTrimId: 'trim-1',
      engineSize: '2.5',
      horsepower: '200',
      features: ['sunroof'],
      latitude: 23.6,
      longitude: 58.4,
    } as CarFormData
    useCarEditStore.setState({
      listingId: 'car-9',
      opened,
      formData: { ...opened, carTrimId: '', engineSize: '', features: [], latitude: null, longitude: null },
    })
    const { save } = await saveHook(editTarget(CAR_SECTION))

    await save()

    expect(update.mock.calls[0][1]).toMatchObject({
      brandId: 'brand-1',
      carTrimId: null,
      engineSize: null,
      features: [],
      latitude: null,
      longitude: null,
      horsepower: 200,
    })
  })

  it('leaves the new ad being written alone while an edit is saved', async () => {
    fill({ title: 'مسودة لم تُنشر' })
    openEdit({ carModelId: 'model-2' })
    const { save } = await saveHook(editTarget(CAR_SECTION))

    await save()

    expect(update.mock.calls[0][1]).toMatchObject({ brandId: 'brand-1', carModelId: 'model-2' })
    expect(useCarWizardStore.getState().formData.title).toBe('مسودة لم تُنشر')
  })
})
