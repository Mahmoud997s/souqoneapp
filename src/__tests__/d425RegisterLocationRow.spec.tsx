import { StyleSheet } from 'react-native'
import { act, fireEvent, render } from '@testing-library/react-native'
import { GovernorateWilayaSelect } from '../components/ui/GovernorateWilayaSelect'
import RegisterScreen from '../../app/(auth)/register'
import { locationsApi } from '../api/locations'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { AUTH_COPY } from '../constants/authMessages'

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}))

jest.mock('../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn(),
    getWilayas: jest.fn(),
  },
}))

jest.mock('../api/auth', () => ({
  authApi: {
    register: jest.fn(),
  },
}))

jest.mock('../store/authStore', () => ({
  useAuthStore: (selector?: (state: { setSession: jest.Mock }) => unknown) => {
    const state = { setSession: jest.fn() }
    return selector ? selector(state) : state
  },
}))

jest.mock('../components/ui/ModalToastHost', () => ({
  ModalToastHost: () => null,
}))

const MOCK_GOVS = [
  { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
  { id: 2, nameAr: 'شمال الباطنة', nameEn: 'North Al Batinah' },
]

const MOCK_WILAYAS = [
  { id: 10, nameAr: 'السيب', nameEn: 'Seeb' },
  { id: 11, nameAr: 'صحار', nameEn: 'Sohar' },
]

describe('D-425: GovernorateWilayaSelect row + notched mode for register screen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(locationsApi.getGovernorates as jest.Mock).mockResolvedValue(MOCK_GOVS)
    ;(locationsApi.getWilayas as jest.Mock).mockResolvedValue(MOCK_WILAYAS)
  })

  it('(a) default props (no layout/fieldStyle) keep stacked GlassPickerButton look unchanged for shared callers', async () => {
    const view = await render(
      <GovernorateWilayaSelect
        governorateId={null}
        wilayaId={null}
        onLocationChange={jest.fn()}
      />
    )

    expect(view.queryByTestId('gov-wilaya-row')).toBeNull()
    expect(view.getByTestId('gov-picker-btn-glass-layers')).toBeTruthy()
    expect(view.getByTestId('wilaya-picker-btn-glass-layers')).toBeTruthy()
    expect(view.queryByTestId('gov-picker-btn-notched-label')).toBeNull()
    expect(view.queryByTestId('wilaya-picker-btn-notched-label')).toBeNull()

    const govStyle = StyleSheet.flatten(view.getByTestId('gov-picker-btn').props.style)
    expect(govStyle.height).toBe(46)
  })

  it('(b) layout="row" fieldStyle="notched" renders equal-width siblings in one row with notched metrics, no glass, disabled wilaya until gov selected, and working modals', async () => {
    const onLocationChange = jest.fn()
    const view = await render(
      <GovernorateWilayaSelect
        governorateId={null}
        wilayaId={null}
        govLabelText={AUTH_COPY.register.governorateLabel}
        cityLabelText={AUTH_COPY.register.wilayaLabel}
        onLocationChange={onLocationChange}
        showCity={true}
        layout="row"
        fieldStyle="notched"
      />
    )

    const row = view.getByTestId('gov-wilaya-row')
    const rowStyle = StyleSheet.flatten(row.props.style)
    expect(rowStyle.flexDirection).toBe('row')
    expect(rowStyle.gap).toBe(Spacing.space3)

    // No GlassPickerButton / glass layers
    expect(view.queryByTestId('gov-picker-btn-glass-layers')).toBeNull()
    expect(view.queryByTestId('wilaya-picker-btn-glass-layers')).toBeNull()

    // Notched labels without extra asterisk
    const govNotchedLabel = view.getByTestId('gov-picker-btn-notched-label')
    const wilayaNotchedLabel = view.getByTestId('wilaya-picker-btn-notched-label')
    expect(govNotchedLabel.props.children).toBe(AUTH_COPY.register.governorateLabel)
    expect(wilayaNotchedLabel.props.children).toBe(AUTH_COPY.register.wilayaLabel)
    expect(StyleSheet.flatten(govNotchedLabel.props.style).backgroundColor).toBe(Colors.surfaceAlt)
    expect(StyleSheet.flatten(govNotchedLabel.props.style).top).toBe(-9)

    // Notched box metrics match AppInput notched mode
    const govBtn = view.getByTestId('gov-picker-btn')
    const govStyle = StyleSheet.flatten(govBtn.props.style)
    expect(govStyle.height).toBe(50)
    expect(govStyle.borderRadius).toBe(Radius.md)
    expect(govStyle.borderWidth).toBe(1)
    expect(govStyle.borderColor).toBe(Colors.slateBorderStrong)
    expect(govStyle.backgroundColor).toBe(Colors.surfaceAlt)
    expect(govStyle.paddingHorizontal).toBe(14)

    // Placeholder text truncates single-line with ellipsis
    const govPlaceholder = view.getByText('اختر المحافظة')
    expect(govPlaceholder.props.numberOfLines).toBe(1)
    expect(govPlaceholder.props.ellipsizeMode).toBe('tail')

    // Wilaya has disabled look until governorate selected (box & floating label both use neutralBorder); tapping keeps today's behaviour (opens gov modal)
    const wilayaBtn = view.getByTestId('wilaya-picker-btn')
    const wilayaStyle = StyleSheet.flatten(wilayaBtn.props.style)
    expect(wilayaStyle.opacity).toBe(0.6)
    expect(wilayaStyle.backgroundColor).toBe(Colors.neutralBorder)
    expect(StyleSheet.flatten(wilayaNotchedLabel.props.style).backgroundColor).toBe(
      Colors.neutralBorder
    )

    await act(async () => {
      fireEvent.press(wilayaBtn)
    })
    expect(view.getByText('حدد المحافظة لعرض الولايات التابعة لها')).toBeTruthy()

    // Select governorate -> calls onLocationChange(1, 0, 'مسقط', '')
    await act(async () => {
      fireEvent.press(view.getByText('مسقط'))
    })
    expect(onLocationChange).toHaveBeenCalledWith(1, 0, 'مسقط', '')

    // Re-render with governorateId=1 -> wilaya enabled (no disabled tint, label background restored to surfaceAlt), opens wilaya modal and selects
    await view.rerender(
      <GovernorateWilayaSelect
        governorateId={1}
        wilayaId={null}
        govLabelText={AUTH_COPY.register.governorateLabel}
        cityLabelText={AUTH_COPY.register.wilayaLabel}
        onLocationChange={onLocationChange}
        showCity={true}
        layout="row"
        fieldStyle="notched"
      />
    )
    const enabledWilayaBtn = view.getByTestId('wilaya-picker-btn')
    const enabledWilayaStyle = StyleSheet.flatten(enabledWilayaBtn.props.style)
    expect(enabledWilayaStyle.opacity).toBe(1)
    expect(enabledWilayaStyle.backgroundColor).toBe(Colors.surfaceAlt)
    expect(
      StyleSheet.flatten(view.getByTestId('wilaya-picker-btn-notched-label').props.style)
        .backgroundColor
    ).toBe(Colors.surfaceAlt)

    await act(async () => {
      fireEvent.press(enabledWilayaBtn)
    })
    expect(view.getByText('اختر الولاية (مسقط)')).toBeTruthy()

    await act(async () => {
      fireEvent.press(view.getByText('السيب'))
    })
    expect(onLocationChange).toHaveBeenCalledWith(1, 10, 'مسقط', 'السيب')
  })

  it('(b2) notched mode renders govError and cityError beneath each field with error border and label colors', async () => {
    const view = await render(
      <GovernorateWilayaSelect
        governorateId={null}
        wilayaId={null}
        govLabelText="المحافظة"
        cityLabelText="الولاية"
        govError="مطلوب المحافظة"
        cityError="مطلوب الولاية"
        onLocationChange={jest.fn()}
        layout="row"
        fieldStyle="notched"
      />
    )

    expect(view.getByTestId('gov-picker-btn-error').props.children).toBe('مطلوب المحافظة')
    expect(view.getByTestId('wilaya-picker-btn-error').props.children).toBe('مطلوب الولاية')
    expect(StyleSheet.flatten(view.getByTestId('gov-picker-btn').props.style).borderColor).toBe(
      Colors.error
    )
    expect(StyleSheet.flatten(view.getByTestId('wilaya-picker-btn').props.style).borderColor).toBe(
      Colors.error
    )
    expect(
      StyleSheet.flatten(view.getByTestId('gov-picker-btn-notched-label').props.style).color
    ).toBe(Colors.error)
  })

  it('(c) app/(auth)/register.tsx renders GovernorateWilayaSelect in row + notched mode without glass', async () => {
    const view = await render(<RegisterScreen />)

    const row = view.getByTestId('gov-wilaya-row')
    expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row')
    expect(view.queryByTestId('gov-picker-btn-glass-layers')).toBeNull()
    expect(view.queryByTestId('wilaya-picker-btn-glass-layers')).toBeNull()
    expect(view.getByTestId('gov-picker-btn-notched-label').props.children).toBe(
      AUTH_COPY.register.governorateLabel
    )
    expect(view.getByTestId('wilaya-picker-btn-notched-label').props.children).toBe(
      AUTH_COPY.register.wilayaLabel
    )
    expect(StyleSheet.flatten(view.getByTestId('gov-picker-btn').props.style).height).toBe(50)
    expect(StyleSheet.flatten(view.getByTestId('wilaya-picker-btn').props.style).height).toBe(50)
  })
})
