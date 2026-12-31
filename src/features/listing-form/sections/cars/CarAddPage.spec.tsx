import { useEffect } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { Platform } from 'react-native'
import { carsApi } from '../../../../api/cars'
import { router } from 'expo-router'
import { choosePhotoSource } from '../../../../__tests__/helpers/choosePhotoSource'
import { toastService } from '../../../../store/toastStore'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import { FormProvider, useErrorsStore } from '../../form/context'
import { StepView } from '../../form/StepView'
import { CAR_SECTION } from './section'
import { CAR_STEPS } from './steps'
import { storeBinding } from '../../save/binding'
import { CarAddPage, CarDraftPage } from './pages'

const mockRenders: Record<string, number> = {}
const mockCount = (name: string) => {
  mockRenders[name] = (mockRenders[name] ?? 0) + 1
}

jest.mock('../../../../components/ui/AppInput', () => {
  const actual = jest.requireActual('../../../../components/ui/AppInput')
  const React = require('react')
  return {
    ...actual,
    AppInput: (props: { testID: string }) => {
      mockCount(props.testID)
      return React.createElement(actual.AppInput, props)
    },
  }
})
jest.mock('../../ui/StepRail', () => {
  const actual = jest.requireActual('../../ui/StepRail')
  const React = require('react')
  return {
    StepRail: (props: object) => {
      mockCount('rail')
      return React.createElement(actual.StepRail, props)
    },
  }
})
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  MediaTypeOptions: { Images: 'Images' },
}))
jest.mock('../../../../utils/requestPermission', () => ({
  mediaLibraryAdapter: {},
  cameraPermissionAdapter: { id: 'camera' },
  requestPermission: jest.fn().mockResolvedValue({ granted: true }),
}))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn().mockResolvedValue([{ id: 1, nameAr: 'مسقط' }]),
    getWilayas: jest.fn().mockResolvedValue([{ id: 7, nameAr: 'السيب' }]),
  },
}))
jest.mock('../../../../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([{ id: 'b1', name: 'Toyota', nameAr: 'تويوتا', slug: 'toyota' }]),
    getModels: jest.fn().mockResolvedValue([]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

const store = () => useCarWizardStore.getState()
const form = (patch: Partial<CarFormData>, step = 1) =>
  useCarWizardStore.setState({ currentStep: step, formData: { ...store().formData, ...patch } })

const withQueries = (children: React.ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
    {children}
  </QueryClientProvider>
)

const open = () => render(withQueries(<CarAddPage />))

/** A step drawn with a check's errors already shown. */
function StepWithErrors({ step, fields }: { step: number; fields: string[] }) {
  const errors = useErrorsStore()
  useEffect(() => {
    errors.getState().show(Object.fromEntries(fields.map((field) => [field, `خطأ ${field}`])))
  }, [errors, fields])
  return (
    <FormProvider binding={storeBinding(useCarWizardStore)} errors={errors}>
      <StepView step={CAR_STEPS[step - 1]} required={() => []} onFirstError={() => {}} />
    </FormProvider>
  )
}

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  for (const name of Object.keys(mockRenders)) delete mockRenders[name]
  store().resetForm()
})
afterEach(async () => {
  await cleanup()
})

describe('adding a car', () => {
  it('stays on a step with something wrong, says what, and moves on once it is right', async () => {
    await open()

    await press('wizard-next-btn')

    expect(store().currentStep).toBe(1)
    expect(screen.getByTestId('field-error-dealType')).toBeTruthy()

    await press('choice-dealType-SALE')
    expect(screen.queryByTestId('field-error-dealType')).toBeNull()
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-title'), 'تويوتا كامري 2022')
      fireEvent.changeText(screen.getByTestId('input-description'), 'سيارة نظيفة جداً بدون حوادث')
    })
    await press('wizard-next-btn')

    expect(store().currentStep).toBe(2)
    expect(screen.getByTestId('upload-action-box')).toBeTruthy()
  })

  it('draws again only the field that is typed in', async () => {
    form({ dealType: 'SALE' })
    await open()
    // The first letter makes a draft worth asking about before leaving, which the page shows.
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-title'), 'س')
    })
    const before = { ...mockRenders }

    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-title'), 'ت')
    })
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-title'), 'تو')
    })

    expect(mockRenders['input-title']).toBe(before['input-title'] + 2)
    expect(mockRenders['input-description']).toBe(before['input-description'])
    expect(mockRenders.rail).toBe(before.rail)
  })

  it.each([
    ['the numbers in the folded card', 3, ['horsepower', 'doors', 'seats']],
    ['the rental terms', 4, ['minRentalDays', 'depositAmount', 'kmLimitPerDay', 'cancellationPolicy']],
  ])('shows what stops the next button under %s', async (_name, step, fields) => {
    form({ dealType: 'RENTAL' })
    await render(withQueries(<StepWithErrors step={step} fields={fields} />))

    for (const field of fields) expect(screen.getByText(`خطأ ${field}`)).toBeTruthy()
  })

  it('adds photos from the library, makes one the cover and removes one', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://a.jpg' }, { uri: 'file://b.jpg' }],
    } as ImagePicker.ImagePickerResult)
    form({ dealType: 'SALE' }, 2)
    await open()

    expect(screen.queryByText(/اختيارية في «مطلوب»/)).toBeNull()
    await press('upload-action-box')
    const { onDismiss } = screen.getByTestId('photo-source-window').props
    await press('option-library')
    // iOS opens the library only once the sheet has gone.
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled()
    await act(async () => onDismiss())
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(expect.objectContaining({ selectionLimit: 20 }))

    await press('thumb-1')
    // A changed key empties the view, so the photo before is not shown while this one loads.
    expect(screen.getByTestId('hero-photo').props.recyclingKey).toBe('file://b.jpg')
    await press('make-cover')
    expect(store().formData.images.map((p) => p.uri)).toEqual(['file://b.jpg', 'file://a.jpg'])

    await press('remove-photo')
    expect(store().formData.images.map((p) => p.uri)).toEqual(['file://a.jpg'])
  })

  it('takes a photo with the camera when that is what is chosen', async () => {
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://shot.jpg' }],
    } as ImagePicker.ImagePickerResult)
    form({ dealType: 'SALE' }, 2)
    await open()

    await press('upload-action-box')
    await choosePhotoSource('camera')

    expect(store().formData.images.map((p) => p.uri)).toEqual(['file://shot.jpg'])
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled()
  })

  it('opens what is chosen at once on Android, which never reports the sheet gone', async () => {
    const os = Platform.OS
    Platform.OS = 'android'
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({ canceled: true, assets: null })
    form({ dealType: 'SALE' }, 2)
    await open()

    await press('upload-action-box')
    await press('option-camera')
    Platform.OS = os

    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(1)
  })

  it('keeps the chosen photos on screen while more are being read', async () => {
    let finish: (result: ImagePicker.ImagePickerResult) => void = () => {}
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    form({ dealType: 'SALE', images: [{ uri: 'file://a.jpg' }] }, 2)
    await open()

    await press('add-photos')
    await choosePhotoSource('library')

    expect(screen.getByTestId('thumb-0')).toBeTruthy()
    expect(screen.getByTestId('add-photos').props.accessibilityState).toEqual(expect.objectContaining({ busy: true }))
    await act(async () => finish({ canceled: false, assets: [{ uri: 'file://b.jpg' }] } as ImagePicker.ImagePickerResult))
    expect(store().formData.images.map((p) => p.uri)).toEqual(['file://a.jpg', 'file://b.jpg'])
  })
})

describe('picking from a list', () => {
  it('opens the wilayas of the governorate that was picked', async () => {
    form({ dealType: 'SALE' }, 4)
    await open()

    await press('gov-picker-btn')
    await press('option-1')
    await press('wilaya-picker-btn')
    await press('option-7')

    expect(store().formData).toEqual(expect.objectContaining({ governorateId: 1, wilayaId: 7 }))
  })

  it('narrows the list by what is typed, and starts the next list unsearched', async () => {
    form({ dealType: 'SALE' }, 4)
    await open()

    await press('gov-picker-btn')
    await act(async () => fireEvent.changeText(screen.getByTestId('pick-search'), 'ظفار'))
    expect(screen.queryByTestId('option-1')).toBeNull()
    await act(async () => fireEvent.changeText(screen.getByTestId('pick-search'), 'مسق'))
    await press('option-1')
    await press('wilaya-picker-btn')

    expect(screen.getByTestId('pick-search').props.value).toBe('')
    expect(screen.getByTestId('option-7')).toBeTruthy()
  })

  it('keeps a catalog row closed until its list has arrived', async () => {
    let arrive: (brands: unknown[]) => void = () => {}
    jest.mocked(carsApi.getBrands).mockReturnValueOnce(new Promise((resolve) => (arrive = resolve)) as never)
    form({ dealType: 'SALE' }, 3)
    await open()

    expect(screen.getByTestId('pick-brand').props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }))
    await act(async () => arrive([{ id: 'b1', name: 'Toyota', nameAr: 'تويوتا', slug: 'toyota' }]))
    await waitFor(() => expect(screen.getByTestId('pick-brand').props.accessibilityState).toEqual(expect.objectContaining({ disabled: false })))
    await press('pick-brand')

    expect(screen.getByTestId('option-b1')).toBeTruthy()
  })
})

describe('a switch', () => {
  it('turns on and off with a press and says which it is', async () => {
    form({ dealType: 'SALE' }, 4)
    await open()
    const toggle = () => screen.getByTestId('switch-whatsappEnabled')

    await press('switch-whatsappEnabled')
    expect(store().formData.whatsappEnabled).toBe(true)
    expect(toggle().props.accessibilityState).toEqual(expect.objectContaining({ checked: true }))

    await press('switch-whatsappEnabled')
    expect(store().formData.whatsappEnabled).toBe(false)
  })
})

describe('the review before publishing', () => {
  it('shows every section as filled, and each edit link opens its own step', async () => {
    form({ dealType: 'RENTAL', title: 'سيارة للإيجار', dailyPrice: '20', minRentalDays: '3', kmLimitPerDay: '250' }, 5)
    await open()

    expect(screen.getByText('شكلها جاهز، راجع وانشر')).toBeTruthy()
    expect(screen.getByText('250 كم')).toBeTruthy()
    expect(screen.getByText('3 يوم')).toBeTruthy()

    await press('review-edit-4')

    expect(store().currentStep).toBe(4)
  })
})

describe('the draft page', () => {
  it('says where the draft stopped, and carries on from there', async () => {
    form({ title: 'كامري' }, 3)
    await render(<CarDraftPage />)

    expect(screen.getByText(/وقفت عند المواصفات/)).toBeTruthy()
    await press('draft-resume')

    expect(router.replace).toHaveBeenCalledWith('/cars/new')
    expect(store().formData.title).toBe('كامري')
  })

  it.each(['draft-fresh', 'draft-discard'])('asks before %s throws the draft away', async (button) => {
    const confirm = jest.spyOn(toastService, 'confirm').mockImplementation(() => {})
    form({ title: 'كامري' }, 3)
    await render(<CarDraftPage />)

    await press(button)
    expect(store().formData.title).toBe('كامري')

    await act(async () => confirm.mock.calls[0][0].onConfirm())
    expect(store().formData.title).toBe('')
    confirm.mockRestore()
  })
})

describe('the fields marked as required', () => {
  it('follows the deal and the condition', () => {
    const sale = CAR_SECTION.required(3, { dealType: 'SALE' })
    expect(sale).toEqual(expect.arrayContaining(['brandId', 'carModelId', 'year', 'condition', 'mileage']))
    const unused = CAR_SECTION.required(3, { dealType: 'SALE', condition: 'NEW' })
    expect(unused).toContain('condition')
    expect(unused).not.toContain('mileage')
    const wanted = CAR_SECTION.required(3, { dealType: 'WANTED' })
    expect(wanted).not.toContain('condition')
    expect(wanted).not.toContain('mileage')
    expect(CAR_SECTION.required(4, { dealType: 'RENTAL' })).not.toContain('dailyPrice')
    expect(CAR_SECTION.required(4, { dealType: 'SALE' })).toContain('price')
  })
})
