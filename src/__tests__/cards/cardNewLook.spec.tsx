/**
 * Stage 3 card look in ListingCardBase:
 * - a dark shade under the photo, with the price, "قابل للتفاوض", the place and the photo count on it;
 * - no shade and dark text when there is no photo;
 * - the seller (photo, or first letter when there is none), verified mark and time under the pills;
 * - search hides the seller and shows only the time;
 * - the quick chat button: shown for others' listings, hidden for the owner, on slider cards
 *   and on owner cards; a guest goes to sign-in, a signed-in user starts the chat.
 */
import React from 'react'
import { AccessibilityInfo, Platform, StyleSheet, processColor } from 'react-native'
import { configure, render, act, cleanup, fireEvent } from '@testing-library/react-native'
import { ListingCardBase, type ListingCardPill } from '../../components/ui/ListingCardBase'
import { CARD_QUICK_CHAT_LABEL } from '../../components/ui/CardQuickChatButton'
import { CardSystem, CARD_IMAGE_SHADE_RATIO } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { loginRoute } from '../../navigation/listingRoutes'

// These checks read what the card draws on its photo. VoiceOver skips that part,
// because the card's own label already reads it (plan G6), so look in hidden parts too.
configure({ defaultIncludeHiddenElements: true })

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}` }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}` }),
  }
})
jest.mock('expo-glass-effect', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  const Glass = (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: 'mock-native-glass-view', ...props })
  return {
    GlassView: Glass,
    GlassContainer: Glass,
    isLiquidGlassAvailable: () => true,
    isGlassEffectAPIAvailable: () => true,
  }
})
jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return { BlurView: (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: 'mock-blur-view', ...props }) }
})

const mockPush = jest.fn()
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), router: { push: jest.fn() } }))

const mockAuth: { user: { id: string } | null; isLoggedIn: boolean } = { user: { id: 'viewer-1' }, isLoggedIn: true }
jest.mock('../../store/authStore', () => ({
  useAuthStore: Object.assign((select?: (state: typeof mockAuth) => unknown) => (select ? select(mockAuth) : mockAuth), { getState: () => mockAuth }),
}))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn() }),
}))

const mockStartChat = jest.fn(() => Promise.resolve(null))
const mockUseStartChat = jest.fn((_type: string, _id: string, _options?: { toastErrors?: boolean }) => ({
  startChat: mockStartChat,
}))
jest.mock('../../hooks/useStartChat', () => ({
  useStartChat: (type: string, id: string, options?: { toastErrors?: boolean }) => mockUseStartChat(type, id, options),
}))

const pills: ListingCardPill[] = [{ key: 'year', label: '2024' }]
const originalOS = Platform.OS

const photos = ['https://img.test/1.jpg', 'https://img.test/2.jpg']

const baseItem = {
  id: 'car-7',
  title: 'تويوتا كامري',
  price: 8500,
  currency: 'OMR',
  status: 'ACTIVE',
  createdAt: '2026-12-01T10:00:00Z',
  images: ['https://img.test/1.jpg', 'https://img.test/2.jpg'],
  sellerId: 'seller-9',
  sellerName: 'سالم الهنائي',
  contactEntityType: 'LISTING' as const,
}

type RenderProps = Omit<Partial<React.ComponentProps<typeof ListingCardBase>>, 'item'> & { item?: Record<string, unknown> }

async function renderCard(props: RenderProps = {}) {
  const { item, ...rest } = props
  const view = await render(
    <ListingCardBase
      item={{ ...baseItem, ...item }}
      title="تويوتا كامري"
      priceLabel="8,500 ر.ع"
      location="مسقط، بوشر"
      onPress={jest.fn()}
      pills={pills}
      displayImages={photos}
      fullWidth
      {...rest}
    />,
  )
  await act(async () => {})
  return view
}

describe('ListingCardBase stage 3 look', () => {
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
    mockAuth.user = { id: 'viewer-1' }
    mockAuth.isLoggedIn = true
    mockPush.mockClear()
    mockStartChat.mockClear()
    mockUseStartChat.mockClear()
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  describe('on the photo', () => {
    it('draws a light shade over the bottom 40% of the photo, from clear to black 30% to black 55%', async () => {
      const view = await renderCard()
      const shade = view.getByTestId('listing-card-image-shade')
      // The native gradient view gets the colours already converted to numbers
      expect(shade.props.colors).toEqual(
        [Colors.scrimDark00, Colors.scrimDark30, Colors.scrimDark55].map((c) => processColor(c)),
      )
      expect(Colors.scrimDark30).toBe('rgba(0, 0, 0, 0.30)')
      expect(Colors.scrimDark55).toBe('rgba(0, 0, 0, 0.55)')
      const style = StyleSheet.flatten(shade.props.style)
      expect(style.position).toBe('absolute')
      expect(style.bottom).toBe(0)
      expect(style.height).toBe(Math.round(CardSystem.fullWidthHeight * CARD_IMAGE_SHADE_RATIO))
      expect(CARD_IMAGE_SHADE_RATIO).toBe(0.4)
      // The shade and the text on it let taps and swipes through to the photo
      expect(shade.props.pointerEvents).toBe('none')
      expect(view.getByTestId('listing-card-image-info').props.pointerEvents).toBe('none')
    })

    it('gives the price, "قابل للتفاوض" and the place a soft dark halo, so white text reads on a bright photo', async () => {
      const view = await renderCard({ isPriceNegotiable: true })
      for (const id of ['listing-card-price', 'listing-card-negotiable']) {
        const style = StyleSheet.flatten(view.getByTestId(id).props.style)
        expect(style.textShadowColor).toBe(Colors.scrimDark65)
        expect(style.textShadowOffset).toEqual({ width: 0, height: 1 })
        expect(style.textShadowRadius).toBe(4)
      }
      const place = StyleSheet.flatten(view.getByText('مسقط، بوشر').props.style)
      expect(place.textShadowColor).toBe(Colors.scrimDark65)
      expect(place.textShadowRadius).toBe(4)
    })

    it('keeps the photo the same size: only the shade changed', async () => {
      const view = await renderCard()
      const container = StyleSheet.flatten(view.getByTestId('listing-card-image-container').props.style)
      expect(container.height).toBe(CardSystem.fullWidthHeight)
    })

    it('keeps the slider photo at 170, with the shade on its bottom 68', async () => {
      const slider = await renderCard({ compactBody: true, imageHeight: 170 })
      expect(StyleSheet.flatten(slider.getByTestId('listing-card-image-container').props.style).height).toBe(170)
      expect(StyleSheet.flatten(slider.getByTestId('listing-card-image-shade').props.style).height).toBe(68)
    })

    it('puts the price, "قابل للتفاوض", the place and the photo count on the photo in light text', async () => {
      const view = await renderCard({ isPriceNegotiable: true })
      const info = view.getByTestId('listing-card-image-info')
      expect(info).toBeTruthy()
      const price = view.getByTestId('listing-card-price')
      expect(price.props.children).toBe('8,500 ر.ع')
      expect(StyleSheet.flatten(price.props.style).color).toBe(Colors.white)
      expect(view.getByTestId('listing-card-negotiable').props.children).toBe('قابل للتفاوض')
      expect(view.getByTestId('listing-card-location-row')).toBeTruthy()
      expect(view.getByText('مسقط، بوشر')).toBeTruthy()
      // One photo count, in the row on the photo (the swiper's own count is hidden)
      expect(view.getAllByTestId('card-image-count-badge')).toHaveLength(1)
      // The price is no longer in the card body
      expect(view.queryByTestId('listing-card-price-pill-wrap')).toBeNull()
    })

    it('leaves out "قابل للتفاوض" and the place when the listing has neither', async () => {
      const view = await renderCard({ isPriceNegotiable: false, location: '' })
      expect(view.queryByTestId('listing-card-negotiable')).toBeNull()
      expect(view.queryByTestId('listing-card-location-row')).toBeNull()
    })

    it('with no photo: no shade, no count, and dark text that reads on the light placeholder', async () => {
      const view = await renderCard({ item: { images: [] }, displayImages: [], isPriceNegotiable: true })
      expect(view.getByTestId('listing-card-image-placeholder')).toBeTruthy()
      expect(view.queryByTestId('listing-card-image-shade')).toBeNull()
      expect(view.queryByTestId('card-image-count-badge')).toBeNull()
      expect(StyleSheet.flatten(view.getByTestId('listing-card-price').props.style).color).toBe(Colors.text)
      expect(StyleSheet.flatten(view.getByTestId('listing-card-negotiable').props.style).color).toBe(Colors.primary)
    })
  })

  describe('seller', () => {
    it('shows the seller photo, name, verified mark and time', async () => {
      const view = await renderCard({
        item: { sellerAvatarUrl: 'https://img.test/seller.jpg' },
        isSellerVerified: true,
      })
      expect(view.getByTestId('listing-card-seller-row')).toBeTruthy()
      expect(JSON.stringify(view.getByTestId('listing-card-seller-photo').props.source)).toContain('https://img.test/seller.jpg')
      expect(view.queryByTestId('listing-card-seller-initial')).toBeNull()
      expect(view.getByText('سالم الهنائي')).toBeTruthy()
      expect(view.getByTestId('verified-badge-3d-image')).toBeTruthy()
    })

    it('shows the first letter of the name when the seller has no photo', async () => {
      const view = await renderCard()
      expect(view.queryByTestId('listing-card-seller-photo')).toBeNull()
      const initial = view.getByTestId('listing-card-seller-initial')
      expect(initial).toBeTruthy()
      expect(view.getByText('س')).toBeTruthy()
      expect(StyleSheet.flatten(initial.props.style).backgroundColor).toBe(Colors.paleMint)
    })

    it('falls back to the first letter when the seller photo fails to load', async () => {
      const view = await renderCard({ item: { sellerAvatarUrl: 'https://img.test/broken.jpg' } })
      await act(async () => {
        fireEvent(view.getByTestId('listing-card-seller-photo'), 'error', { nativeEvent: { error: 'failed' } })
      })
      expect(view.queryByTestId('listing-card-seller-photo')).toBeNull()
      expect(view.getByTestId('listing-card-seller-initial')).toBeTruthy()
    })

    it('with no seller name: time only, and the verified mark still shows for a verified seller', async () => {
      const view = await renderCard({ item: { sellerName: undefined }, isSellerVerified: true })
      expect(view.getByTestId('listing-card-time')).toBeTruthy()
      expect(view.getByTestId('verified-badge-3d-image')).toBeTruthy()
      expect(view.queryByTestId('listing-card-seller-initial')).toBeNull()
    })

    it('search (hideSeller): no photo, name or verified mark, only the time', async () => {
      const view = await renderCard({
        item: { sellerAvatarUrl: 'https://img.test/seller.jpg' },
        isSellerVerified: true,
        hideSeller: true,
      })
      expect(view.queryByText('سالم الهنائي')).toBeNull()
      expect(view.queryByTestId('listing-card-seller-photo')).toBeNull()
      expect(view.queryByTestId('listing-card-seller-initial')).toBeNull()
      expect(view.queryByTestId('verified-badge-3d-image')).toBeNull()
      expect(view.getByTestId('listing-card-time')).toBeTruthy()
      // The quick chat button stays on search cards
      expect(view.getByTestId('listing-card-quick-chat')).toBeTruthy()
    })

    it('slider card: one short seller line with the small photo or letter, and no quick chat', async () => {
      const view = await renderCard({ compactBody: true, isSellerVerified: true })
      expect(view.getByTestId('listing-card-seller-line')).toBeTruthy()
      expect(view.queryByTestId('listing-card-seller-row')).toBeNull()
      expect(view.getByTestId('listing-card-seller-initial')).toBeTruthy()
      expect(view.getByText('سالم الهنائي')).toBeTruthy()
      expect(view.queryByTestId('listing-card-quick-chat')).toBeNull()
    })
  })

  describe('quick chat button', () => {
    it('shows "محادثة سريعة" for someone else\'s listing and starts the chat for the listing', async () => {
      const view = await renderCard()
      const button = view.getByTestId('listing-card-quick-chat')
      expect(button.props.accessibilityLabel).toBe(CARD_QUICK_CHAT_LABEL)
      expect(view.getByText('محادثة سريعة')).toBeTruthy()
      expect(mockUseStartChat).toHaveBeenCalledWith('LISTING', 'car-7', { toastErrors: true })

      const stopPropagation = jest.fn()
      await act(async () => {
        fireEvent.press(button, { stopPropagation })
      })
      expect(stopPropagation).toHaveBeenCalled()
      expect(mockStartChat).toHaveBeenCalledTimes(1)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('sends a guest to sign-in, coming back to the listing page, without starting a chat', async () => {
      mockAuth.isLoggedIn = false
      mockAuth.user = null
      const view = await renderCard()
      await act(async () => {
        fireEvent.press(view.getByTestId('listing-card-quick-chat'))
      })
      expect(mockStartChat).not.toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalledWith(loginRoute('/cars/car-7'))
    })

    it('is hidden on the owner\'s own listing', async () => {
      const view = await renderCard({ item: { sellerId: 'viewer-1' } })
      expect(view.queryByTestId('listing-card-quick-chat')).toBeNull()
    })

    it('is hidden on owner cards (my listings actions)', async () => {
      const { Text } = require('react-native')
      const view = await renderCard({ ownerActions: <Text>actions</Text> })
      expect(view.queryByTestId('listing-card-quick-chat')).toBeNull()
    })

    it('is hidden when the card does not know which chat to open', async () => {
      const view = await renderCard({ item: { contactEntityType: undefined } })
      expect(view.queryByTestId('listing-card-quick-chat')).toBeNull()
    })

    it('uses the "mint with shine" style: light gradient, teal text and a soft teal border', async () => {
      const view = await renderCard()
      const button = view.getByTestId('listing-card-quick-chat')
      const style = StyleSheet.flatten(button.props.style)
      expect(style.borderColor).toBe(Colors.primarySoft28)
      expect(Colors.primarySoft28).toBe('rgba(0, 156, 181, 0.28)')
      expect(Colors.paleMint).toBe('#ECF8FA')
      expect(Colors.primary).toBe('#009CB5')
      expect(StyleSheet.flatten(view.getByText('محادثة سريعة').props.style).color).toBe(Colors.primary)
    })
  })

  describe('image pills', () => {
    it('use regular weight text', async () => {
      const view = await renderCard({
        badges: [{ key: 'rental', label: 'إيجار', backgroundColor: Colors.primary, textColor: Colors.white }],
      })
      const label = view.getByText('إيجار')
      expect(StyleSheet.flatten(label.props.style).fontFamily).toBe('Almarai_400Regular')
      expect(view.getByTestId('listing-card-badge-rental')).toBeTruthy()
    })
  })
})

describe('cards pass the press on to the home card motion', () => {
  it('every button on the large and compact cards reports press in and out', async () => {
    const { CardPressFeedbackProvider } = require('../../components/ui/cardPressFeedback')
    const onPressIn = jest.fn()
    const onPressOut = jest.fn()
    const wrap = (node: React.ReactElement) => (
      <CardPressFeedbackProvider value={{ onPressIn, onPressOut }}>{node}</CardPressFeedbackProvider>
    )
    const common = {
      item: baseItem,
      title: 'تويوتا كامري',
      priceLabel: '8,500 ر.ع',
      location: 'مسقط، بوشر',
      onPress: jest.fn(),
      pills,
      displayImages: photos,
    }

    const large = await render(wrap(<ListingCardBase {...common} fullWidth disableImageSwipe />))
    await act(async () => {})
    const ids = ['card-image-static', 'listing-card-details', 'listing-card-share', 'listing-card-favorite', 'listing-card-quick-chat']
    for (const id of ids) {
      await fireEvent(large.getByTestId(id), 'pressIn')
      await fireEvent(large.getByTestId(id), 'pressOut')
    }
    expect(onPressIn).toHaveBeenCalledTimes(ids.length)
    expect(onPressOut).toHaveBeenCalledTimes(ids.length)
    await large.unmount()

    onPressIn.mockClear()
    const small = await render(wrap(<ListingCardBase {...common} variant="small" />))
    await act(async () => {})
    await fireEvent(small.getByTestId('listing-card-small'), 'pressIn')
    await fireEvent(small.getByTestId('listing-card-favorite'), 'pressIn')
    expect(onPressIn).toHaveBeenCalledTimes(2)
  })
})
