import React from 'react'
import { act, renderHook } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { listingsApi } from '../../../../api/listings'
import { uploadsApi } from '../../../../api/uploads'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import { useSaveCar } from './useSaveCar'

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

async function saveHook() {
  const onSaved = jest.fn()
  const client = new QueryClient()
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = await renderHook(() => useSaveCar({ onFieldErrors: jest.fn(), onSaved }), { wrapper })
  const save = () => act(() => hook.result.current.save())
  return { save, onSaved }
}

const photos = [{ uri: 'file://a.jpg' }, { uri: 'file://b.jpg' }]

describe('useSaveCar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    single.mockReset()
    useCarWizardStore.setState({ asideDraft: null })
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
    editMode: true,
    editListingId: 'car-9',
    version: 3,
    originalBrandId: 'brand-1',
    originalCarModelId: 'model-1',
    existingImages: [
      { id: 'i1', url: 'https://files/kept' },
      { id: 'i2', url: 'https://files/second' },
    ],
    originalImageUrls: ['https://files/kept', 'https://files/second'],
    images: [],
  }

  it.each([
    ['leaves them out when none changed', {}, undefined],
    [
      'sends the kept and the new when one is added',
      { images: [photos[0]] },
      ['https://files/kept', 'https://files/second', 'https://files/a'],
    ],
    ['sends what is left when one is removed', { existingImages: [published.existingImages[0]] }, ['https://files/kept']],
    [
      'sends the new order when only the cover changes',
      { existingImages: [...published.existingImages].reverse() },
      ['https://files/second', 'https://files/kept'],
    ],
  ])('saves an edit in one request: %s', async (_case, change, images) => {
    fill({ ...published, ...change })
    uploadsAs('a')
    const { save } = await saveHook()

    await save()

    expect(update).toHaveBeenCalledWith('car-9', expect.objectContaining({ version: 3 }))
    expect(update.mock.calls[0][1].images).toEqual(images)
    expect(update.mock.calls[0][1]).not.toHaveProperty('operationId')
  })
})
