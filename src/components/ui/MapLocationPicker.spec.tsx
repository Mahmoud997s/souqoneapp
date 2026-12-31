import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native'
import * as Location from 'expo-location'
import { openLocationSettings } from '../../services/location/phoneLocation'
import { toastService } from '../../store/toastStore'
import { MapLocationPicker } from './MapLocationPicker'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('./Map', () => 'MapView')
jest.mock('./ModalToastHost', () => ({ ModalToastHost: () => null }))
jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  Accuracy: { Balanced: 3 },
  hasServicesEnabledAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}))
jest.mock('../../services/location/phoneLocation', () => ({
  ...jest.requireActual('../../services/location/phoneLocation'),
  openLocationSettings: jest.fn(),
}))

const phone = jest.mocked(Location)
const answer = (status: string, canAskAgain = true) => ({ status, canAskAgain }) as never
const onConfirm = jest.fn()

async function askForMyPlace() {
  await render(<MapLocationPicker isVisible onClose={jest.fn()} onConfirm={onConfirm} />)
  await act(async () => {
    fireEvent.press(screen.getByTestId('my-location'))
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(toastService, 'show').mockImplementation(() => '')
  jest.spyOn(toastService, 'confirm').mockImplementation(() => '')
  phone.hasServicesEnabledAsync.mockResolvedValue(true)
  phone.getForegroundPermissionsAsync.mockResolvedValue(answer('undetermined'))
  phone.requestForegroundPermissionsAsync.mockResolvedValue(answer('granted'))
  phone.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude: 23.5, longitude: 58.4 } } as never)
})

afterEach(async () => {
  await cleanup()
})

describe("asking the map for the phone's place", () => {
  it('moves the pin there, and hands it over on confirm', async () => {
    await askForMyPlace()
    await act(async () => {
      fireEvent.press(screen.getByText('تأكيد وتثبيت الموقع'))
    })

    expect(onConfirm).toHaveBeenCalledWith(23.5, 58.4)
    expect(toastService.show).not.toHaveBeenCalled()
  })

  it('says so when the permission is refused, and that the map can be moved', async () => {
    phone.requestForegroundPermissionsAsync.mockResolvedValue(answer('denied'))

    await askForMyPlace()

    expect(toastService.show).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'إذن الموقع مرفوض، حرّك الخريطة لتحديد المكان بنفسك' }),
    )
    expect(phone.getCurrentPositionAsync).not.toHaveBeenCalled()
  })

  it.each([
    ['blocked', 'إذن الموقع مرفوض', () => phone.requestForegroundPermissionsAsync.mockResolvedValue(answer('denied', false))],
    ['off', 'خدمة الموقع مغلقة', () => phone.hasServicesEnabledAsync.mockResolvedValue(false)],
  ])('offers the settings when location is %s', async (access, title, arrange) => {
    arrange()

    await askForMyPlace()
    const offer = jest.mocked(toastService.confirm).mock.calls[0][0]
    offer.onConfirm()

    expect(offer.title).toBe(title)
    expect(openLocationSettings).toHaveBeenCalledWith(access)
  })

  it('says so when no place comes back', async () => {
    phone.getCurrentPositionAsync.mockRejectedValue(new Error('no fix'))

    await askForMyPlace()

    expect(toastService.show).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'تعذّر تحديد موقعك، حرّك الخريطة لتحديد المكان بنفسك' }),
    )
  })
})
