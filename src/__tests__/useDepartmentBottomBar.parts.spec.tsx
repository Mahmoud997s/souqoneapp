import React from 'react'
import { View, TouchableOpacity, Text } from 'react-native'
import { render, screen, fireEvent } from '@testing-library/react-native'
import {
  usePartsBottomBar,
  useCarsBottomBar,
  useServicesBottomBar,
  useEquipmentBottomBar,
  useBusesBottomBar,
} from '../components/navigation/useDepartmentBottomBar'
import { navigateToPartForm, navigateToCarForm, navigateToServiceForm, navigateToBusForm } from '../components/ui/DraftResumePrompt'
import { useAuthStore } from '../store/authStore'

jest.mock('../components/ui/DraftResumePrompt', () => ({
  navigateToPartForm: jest.fn(),
  navigateToCarForm: jest.fn(),
  navigateToServiceForm: jest.fn(),
  navigateToBusForm: jest.fn(),
  showDraftResumePrompt: jest.fn(),
  hasMeaningfulPostData: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
  usePathname: () => '/parts',
  useFocusEffect: jest.fn(),
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
}))

function renderBottomBar(bar: ReturnType<typeof usePartsBottomBar>) {
  return (
    <View>
      <TouchableOpacity testID="btn-post" onPress={bar.handlePostPress}>
        <Text>Post</Text>
      </TouchableOpacity>
      <Text testID="tab-count">{String(bar.tabs.length)}</Text>
    </View>
  )
}

function PartsBottomBarHarness() {
  return renderBottomBar(usePartsBottomBar())
}

function CarsBottomBarHarness() {
  return renderBottomBar(useCarsBottomBar())
}

function ServicesBottomBarHarness() {
  return renderBottomBar(useServicesBottomBar())
}

function EquipmentBottomBarHarness() {
  return renderBottomBar(useEquipmentBottomBar())
}

function BusesBottomBarHarness() {
  return renderBottomBar(useBusesBottomBar())
}

describe('useDepartmentBottomBar Specialized Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ user: { id: 'test-user-1' } as any, isLoggedIn: true })
  })

  it('usePartsBottomBar delegates handlePostPress to navigateToPartForm', async () => {
    await render(<PartsBottomBarHarness />)

    fireEvent.press(screen.getByTestId('btn-post'))

    expect(navigateToPartForm).toHaveBeenCalledTimes(1)
  })

  it('useCarsBottomBar delegates handlePostPress to navigateToCarForm', async () => {
    await render(<CarsBottomBarHarness />)

    fireEvent.press(screen.getByTestId('btn-post'))

    expect(navigateToCarForm).toHaveBeenCalledTimes(1)
  })

  it('useServicesBottomBar delegates handlePostPress to navigateToServiceForm', async () => {
    await render(<ServicesBottomBarHarness />)

    fireEvent.press(screen.getByTestId('btn-post'))

    expect(navigateToServiceForm).toHaveBeenCalledTimes(1)
  })

  it('useEquipmentBottomBar configures 5 tabs', async () => {
    await render(<EquipmentBottomBarHarness />)
    expect(screen.getByTestId('tab-count').props.children).toBe('5')
  })

  it('useBusesBottomBar configures 5 tabs', async () => {
    await render(<BusesBottomBarHarness />)
    expect(screen.getByTestId('tab-count').props.children).toBe('5')
  })

  it('useBusesBottomBar delegates handlePostPress to navigateToBusForm', async () => {
    await render(<BusesBottomBarHarness />)

    fireEvent.press(screen.getByTestId('btn-post'))

    expect(navigateToBusForm).toHaveBeenCalledTimes(1)
  })
})
