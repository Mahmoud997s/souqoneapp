import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { ReportSheet } from '../ReportSheet'
import { moderationApi } from '../../../api/moderation'
import { REPORT_REASON_OPTIONS } from '../../../types/moderation.types'

jest.setTimeout(15000)

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: { name: string }) => React.createElement(Text, null, props.name),
  }
})

jest.mock('../../../api/moderation', () => ({
  moderationApi: {
    createReport: jest.fn(),
  },
}))

const mockedCreateReport = jest.mocked(moderationApi.createReport)

describe('D-411 ReportSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(async () => {
    await cleanup()
  })

  it('renders all 7 Arabic reasons, keeps submit disabled until a reason is picked, and updates counter', async () => {
    const view = await render(
      <ReportSheet
        visible
        targetType="LISTING"
        targetId="car-1"
        targetModel="listing"
        onClose={jest.fn()}
      />
    )

    for (const opt of REPORT_REASON_OPTIONS) {
      expect(view.getByText(opt.labelAr)).toBeTruthy()
      expect(view.getByTestId(`report-reason-${opt.value}`)).toBeTruthy()
    }

    const submitBtn = view.getByTestId('report-submit-btn')
    expect(submitBtn.props.accessibilityState?.disabled).toBe(true)

    await fireEvent.changeText(view.getByTestId('report-details-input'), 'إعلان وهمي')
    expect(view.getByTestId('report-details-counter').props.children.join('')).toBe('10/500')

    await fireEvent.press(view.getByTestId('report-reason-SCAM'))
    expect(view.getByTestId('report-submit-btn').props.accessibilityState?.disabled).toBe(false)
  })

  it('submits LISTING report with targetModel and shows success state', async () => {
    const onSubmitted = jest.fn()
    mockedCreateReport.mockResolvedValueOnce({
      data: { id: 'rep-1', status: 'OPEN', alreadyReported: false },
    } as never)

    const view = await render(
      <ReportSheet
        visible
        targetType="LISTING"
        targetId="eq-42"
        targetModel="equipmentListing"
        onClose={jest.fn()}
        onSubmitted={onSubmitted}
      />
    )

    await fireEvent.press(view.getByTestId('report-reason-WRONG_INFO'))
    await fireEvent.changeText(view.getByTestId('report-details-input'), 'السعر غير حقيقي')
    await fireEvent.press(view.getByTestId('report-submit-btn'))

    await waitFor(() => {
      expect(view.getByTestId('report-success-state')).toBeTruthy()
    })

    expect(mockedCreateReport).toHaveBeenCalledWith({
      targetType: 'LISTING',
      targetId: 'eq-42',
      targetModel: 'equipmentListing',
      reason: 'WRONG_INFO',
      details: 'السعر غير حقيقي',
    })
    expect(onSubmitted).toHaveBeenCalledWith({
      id: 'rep-1',
      status: 'OPEN',
      alreadyReported: false,
    })
  })

  it('shows alreadyReported message when backend returns alreadyReported: true', async () => {
    mockedCreateReport.mockResolvedValueOnce({
      data: { alreadyReported: true },
    } as never)

    const view = await render(
      <ReportSheet
        visible
        targetType="USER"
        targetId="user-5"
        onClose={jest.fn()}
      />
    )

    await fireEvent.press(view.getByTestId('report-reason-HARASSMENT'))
    await fireEvent.press(view.getByTestId('report-submit-btn'))

    await waitFor(() => {
      expect(view.getByTestId('report-already-reported-state')).toBeTruthy()
    })
    expect(view.getByText('سبق وبلّغت عن هذا المحتوى')).toBeTruthy()
    expect(mockedCreateReport).toHaveBeenCalledWith({
      targetType: 'USER',
      targetId: 'user-5',
      targetModel: undefined,
      reason: 'HARASSMENT',
      details: undefined,
    })
  })

  it('shows inline error banner on 429 REPORT_LIMIT and 404 while preserving typed details', async () => {
    mockedCreateReport.mockRejectedValueOnce({
      response: { status: 429, data: { code: 'REPORT_LIMIT' } },
    })

    const view = await render(
      <ReportSheet
        visible
        targetType="MESSAGE"
        targetId="msg-99"
        onClose={jest.fn()}
      />
    )

    await fireEvent.press(view.getByTestId('report-reason-OFFENSIVE'))
    await fireEvent.changeText(view.getByTestId('report-details-input'), 'رسالة مسيئة جداً')
    await fireEvent.press(view.getByTestId('report-submit-btn'))

    await waitFor(() => {
      expect(view.getByTestId('report-error-banner')).toBeTruthy()
    })
    expect(view.getByText(/الحد المسموح/)).toBeTruthy()
    expect(view.getByTestId('report-details-input').props.value).toBe('رسالة مسيئة جداً')

    mockedCreateReport.mockRejectedValueOnce({
      response: { status: 404 },
    })
    await fireEvent.press(view.getByTestId('report-submit-btn'))

    await waitFor(() => {
      expect(view.getByText('المحتوى لم يعد متاحاً')).toBeTruthy()
    })
    expect(view.getByTestId('report-details-input').props.value).toBe('رسالة مسيئة جداً')
  })
})
