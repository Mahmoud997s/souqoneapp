import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { usePartWizardStore } from '../../../store/partWizardStore'
import { PART_SECTION } from '../sections/parts/section'
import { AddPage } from './AddPage'
import { DraftRoute } from './DraftRoute'
import { EditPage } from './EditPage'
import { AD_UNCHANGED, DRAFT_KEPT } from './FormBoundary'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))

/** The part section, with one of its parts failing for as long as `isBroken` says. */
function failing(key: 'steps' | 'edit', isBroken: () => boolean): typeof PART_SECTION {
  return Object.create(PART_SECTION, {
    [key]: {
      get: () => {
        if (isBroken()) throw new Error('broken form')
        return PART_SECTION[key]
      },
    },
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  // React reports every error a boundary catches.
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  usePartWizardStore.getState().resetForm()
  usePartWizardStore.getState().updateFields({ title: 'ديسك فرامل أمامي' })
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
})

describe('a form that fails to draw', () => {
  it.each([
    ['adding', AddPage, 'steps', DRAFT_KEPT],
    ['the saved draft', DraftRoute, 'steps', DRAFT_KEPT],
    ['editing', EditPage, 'edit', AD_UNCHANGED],
  ] as const)('says so while %s, instead of closing the app', async (_page, Page, key, reassurance) => {
    await render(<Page section={failing(key, () => true)} />)

    expect(screen.getByText('حصل خطأ')).toBeTruthy()
    expect(screen.getByText(reassurance)).toBeTruthy()
    expect(usePartWizardStore.getState().formData.title).toBe('ديسك فرامل أمامي')
  })

  it('draws the page again when asked to', async () => {
    let isBroken = true
    await render(<DraftRoute section={failing('steps', () => isBroken)} />)

    isBroken = false
    await act(async () => {
      fireEvent.press(screen.getByText('إعادة المحاولة'))
    })

    expect(screen.getByText('ديسك فرامل أمامي')).toBeTruthy()
  })

  it('can be left', async () => {
    await render(<AddPage section={failing('steps', () => true)} />)

    await act(async () => {
      fireEvent.press(screen.getByText('الرجوع'))
    })

    expect(router.back).toHaveBeenCalledTimes(1)
  })
})
