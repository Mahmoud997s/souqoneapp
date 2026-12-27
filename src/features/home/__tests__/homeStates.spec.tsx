import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { useSharedValue } from 'react-native-reanimated'
import { PullCircle } from '../../../components/ui/motion/PullCircle'
import { openSupportMail } from '../../../utils/openSupportMail'
import type { HomeFeedErrorKind } from '../api/homeFeed'
import { FeedSkeleton } from '../components/states/FeedSkeleton'
import { HomeEmptyState } from '../components/states/HomeEmptyState'
import { HomeErrorState } from '../components/states/HomeErrorState'

jest.mock('../../../utils/openSupportMail', () => ({ openSupportMail: jest.fn() }))

describe('an error in the place of the ads', () => {
  const show = (kind: HomeFeedErrorKind) => render(<HomeErrorState kind={kind} onRetry={() => undefined} />)

  it.each([
    ['network', 'لا يوجد اتصال بالإنترنت'],
    ['server', 'تعذّر تحميل الإعلانات'],
    ['rate_limited', 'طلبات كثيرة في وقت قصير'],
  ] as const)('says what happened: %s', async (kind, title) => {
    await show(kind)
    expect(screen.getByRole('header', { name: title })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeTruthy()
  })

  it('offers support only when the fault is ours', async () => {
    await show('server')
    await fireEvent.press(screen.getByRole('button', { name: 'الدعم الفني' }))
    expect(openSupportMail).toHaveBeenCalledTimes(1)
    await show('network')
    expect(screen.queryByRole('button', { name: 'الدعم الفني' })).toBeNull()
  })
})

it.each([
  ['all', 'لا توجد إعلانات الآن'],
  ['parts', 'لا توجد إعلانات في قسم قطع غيار الآن'],
] as const)('names the section that has no ads: %s', async (section, title) => {
  await render(<HomeEmptyState section={section} onAddListing={() => undefined} />)
  expect(screen.getByRole('header', { name: title })).toBeTruthy()
})

it('waits for ads in the shape of large cards', async () => {
  await render(<FeedSkeleton section="cars" />)
  expect(screen.getAllByTestId('card-skeleton', { includeHiddenElements: true })).toHaveLength(2)
})

it('waits for operators in the shape of their own cards', async () => {
  await render(<FeedSkeleton section="operators" />)
  expect(screen.getAllByTestId('operator-card-skeleton', { includeHiddenElements: true })).toHaveLength(4)
})

function PulledCircle({ scrollY }: { scrollY: number }) {
  return <PullCircle testID="pull-circle" scrollY={useSharedValue(scrollY)} isRefreshing={false} />
}

it.each([
  ['hidden at the top of the page', 0, 0],
  ['clear once the room of the pull is as tall as it', -36, 1],
])('the circle of a pull is %s', async (_case, scrollY, opacity) => {
  await render(<PulledCircle scrollY={scrollY} />)
  expect(screen.getByTestId('pull-circle')).toHaveStyle({ opacity })
})
