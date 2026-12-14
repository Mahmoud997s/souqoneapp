import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Keyboard, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { detailRoute } from '../../src/navigation/listingRoutes'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { BrandBar, useBrandBarHeight } from '../../src/components/navigation/BrandBar'
import { BrandHeaderButton } from '../../src/components/navigation/BrandHeader'
import { useGlassSupport } from '../../src/components/navigation/glassSupport'
import { ChatRoomNavTitle } from '../../src/components/chat/ChatRoomNavTitle'
import { ChatConnectionBanner } from '../../src/components/chat/ChatConnectionBanner'
import { useChatRoomLogic } from '../../src/hooks/useChatRoomLogic'
import { MemoizedMessageBubble as MessageBubble } from '../../src/components/chat/MessageBubble'
import { ChatInput } from '../../src/components/chat/ChatInput'
import { ChatBlockedBanner } from '../../src/components/chat/ChatBlockedBanner'
import { ReactionPicker } from '../../src/components/chat/ReactionPicker'
import { ReportSheet } from '../../src/components/moderation'
import { moderationApi } from '../../src/api/moderation'
import { BLOCKED_USERS_QUERY_KEY } from '../../src/hooks/useModeration'
import {
  BLOCK_CONFIRM_MESSAGE_AR,
  BLOCK_CONFIRM_TITLE_AR,
  getBlockErrorMessage,
} from '../../src/utils/moderationErrors'
import type { ReportTargetType } from '../../src/types/moderation.types'
import { useQueryClient } from '@tanstack/react-query'
import { useChatRooms } from '../../src/hooks/useChat'
import { ChatRoom } from '../../src/types/listing.types'
import { useChatStore } from '../../src/store/chatStore'
import { ListingBanner } from '../../src/components/chat/ListingBanner'
import { useChatEntityCard } from '../../src/hooks/useChatEntityCard'
import { ChatSkeleton } from '../../src/components/chat/ChatSkeleton'
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner'
import { getListErrorProps } from '../../src/utils/getListErrorProps'
import * as Clipboard from 'expo-clipboard'
import { toastService, type ActionSheetOption, type ActionSheetAnchor } from '../../src/store/toastStore'
import { fromWireType, getReplyQuoteForMessage } from '../../src/utils/chatMessageType'
import { getMessageDisplayText } from '../../src/utils/chatReplyText'
import { isScrollNearBottom } from '../../src/hooks/useKeyboardVisible'

export function getDateLabel(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''

  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (d.toDateString() === today.toDateString()) {
    return 'اليوم'
  } else if (d.toDateString() === yesterday.toDateString()) {
    return 'أمس'
  } else {
    return d.toLocaleDateString('ar-OM-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
  }
}

export default function ChatRoomScreen() {
  const { id, initialText, otherUserName, otherUserAvatar } = useLocalSearchParams<{ id: string; initialText?: string; otherUserName?: string; otherUserAvatar?: string }>()
  const insets = useSafeAreaInsets()
  const barHeight = useBrandBarHeight()
  const glassSupport = useGlassSupport()
  const queryClient = useQueryClient()
  const setActiveRoomId = useChatStore((s) => s.setActiveRoomId)

  React.useEffect(() => {
    if (id) setActiveRoomId(id)
    return () => setActiveRoomId(null)
  }, [id, setActiveRoomId])
  
  const {
    messages, isLoading, isError, error, isRefetchError, isRefetching, refetch,
    otherUser, isOtherUserTyping, isOtherUserOnline, blockedByMe: serverBlockedByMe, contactUnavailable: serverContactUnavailable, msgText,
    handleTextChange, handleSend, handleCancelUpload, handleRetry, handleRemoveFailedMessage, handleDeleteMessage, handleReact, activeReactMsgId,
    scrollRef, user,
    replyingToMessage, setReplyingToMessage,
    fetchNextPage, hasNextPage, isFetchingNextPage
  } = useChatRoomLogic(id ?? '', initialText, otherUserName, otherUserAvatar)

  const { data: queriedRooms } = useChatRooms()
  const chatRooms = queriedRooms ?? queryClient.getQueryData<ChatRoom[]>(['chat-rooms'])
  const room = chatRooms?.find(r => r.id === id)
  const { listing: bannerListing, isLoadingDetails: isBannerLoading } = useChatEntityCard(room)
  const roomOtherParticipant = room?.participants?.find(p => p.id !== user?.id)
  const otherUserId = otherUser?.id || roomOtherParticipant?.id

  const [reportTarget, setReportTarget] = React.useState<{
    targetType: ReportTargetType
    targetId: string
  } | null>(null)
  const [localBlockState, setLocalBlockState] = React.useState<'blocked' | 'unblocked' | null>(null)
  const [isBlockBusy, setIsBlockBusy] = React.useState(false)

  const effectiveBlockedByMe =
    localBlockState === 'blocked'
      ? true
      : localBlockState === 'unblocked'
        ? false
        : Boolean(serverBlockedByMe ?? room?.blockedByMe)

  const effectiveContactUnavailable =
    localBlockState === 'blocked'
      ? true
      : localBlockState === 'unblocked'
        ? false
        : Boolean(serverContactUnavailable ?? room?.contactUnavailable ?? effectiveBlockedByMe)

  const displayName =
    otherUserName ||
    otherUser?.name ||
    roomOtherParticipant?.displayName ||
    roomOtherParticipant?.username ||
    room?.listing?.title ||
    'المحادثة'

  const displayAvatar =
    otherUserAvatar ||
    otherUser?.avatar ||
    roomOtherParticipant?.avatarUrl ||
    roomOtherParticipant?.avatar ||
    undefined

  const [showReactionPicker, setShowReactionPicker] = React.useState(false)
  const [selectedMsgId, setSelectedMsgId] = React.useState<string | null>(null)
  const isNearBottomRef = React.useRef(true)
  const hasScrolledInitialRef = React.useRef(false)
  const listHeightRef = React.useRef(0)
  const contentHeightRef = React.useRef(0)
  const isScrollableContentRef = React.useRef(true)
  const [isMeasuredShortThread, setIsMeasuredShortThread] = React.useState(false)
  const messagesLengthRef = React.useRef(messages.length)
  messagesLengthRef.current = messages.length

  const updateScrollOverflow = React.useCallback((listH: number, contentH: number) => {
    listHeightRef.current = listH
    contentHeightRef.current = contentH
    const nextShort = listH > 0 && contentH > 0 && contentH <= listH + 1
    isScrollableContentRef.current = !nextShort
    setIsMeasuredShortThread((prev) => (prev === nextShort ? prev : nextShort))
  }, [])

  React.useEffect(() => {
    hasScrolledInitialRef.current = false
  }, [id])

  const handleInitialListLoad = React.useCallback(() => {
    if (hasScrolledInitialRef.current || messagesLengthRef.current === 0) return
    hasScrolledInitialRef.current = true
    const hasMeasuredShortThread =
      listHeightRef.current > 0 && contentHeightRef.current > 0 && !isScrollableContentRef.current
    if (hasMeasuredShortThread) return
    scrollRef.current?.scrollToEnd({ animated: false })
  }, [scrollRef])

  React.useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    let rafId: number | null = null

    const sub = Keyboard.addListener(showEvent, () => {
      const hasMeasuredShortThread =
        listHeightRef.current > 0 && contentHeightRef.current > 0 && !isScrollableContentRef.current
      if (!isNearBottomRef.current || messagesLengthRef.current === 0 || hasMeasuredShortThread) return
      if (rafId !== null) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        rafId = null
        scrollRef.current?.scrollToEnd({ animated: true })
      })
    })

    return () => {
      sub.remove()
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [scrollRef])

  const handleSelectMessage = React.useCallback((msgId: string, anchor?: ActionSheetAnchor) => {
    const msg = messages.find(m => m.id === msgId)
    if (!msg) return
    const isOwn = msg.senderId === user?.id

    const options: ActionSheetOption[] = [
      { text: 'رد', icon: 'arrow-undo-outline', onPress: () => setReplyingToMessage(msg), style: 'default' },
      { text: 'إضافة تفاعل', icon: 'happy-outline', onPress: () => { setSelectedMsgId(msgId); setShowReactionPicker(true); }, style: 'default' },
    ]

    if (fromWireType(msg.type) === 'TEXT' && getMessageDisplayText(msg.content)) {
      options.push({
        text: 'نسخ النص',
        icon: 'copy-outline',
        onPress: () => {
          void Clipboard.setStringAsync(getMessageDisplayText(msg.content)).then(() => {
            toastService.show({ kind: 'success', title: 'تم نسخ النص' })
          })
        },
        style: 'default',
      })
    }

    if (isOwn) {
      options.push({
        text: 'حذف الرسالة',
        icon: 'trash-outline',
        style: 'destructive',
        onPress: () => {
          toastService.confirm({
            title: 'حذف الرسالة',
            message: 'هل أنت متأكد من حذف هذه الرسالة؟',
            intent: 'danger',
            confirmLabel: 'حذف',
            cancelLabel: 'إلغاء',
            onConfirm: () => handleDeleteMessage(msgId),
          })
        }
      })
    } else if (!msg.id.startsWith('temp-')) {
      options.push({
        text: 'إبلاغ عن الرسالة',
        icon: 'flag-outline',
        style: 'destructive',
        onPress: () => setReportTarget({ targetType: 'MESSAGE', targetId: msg.id }),
        testID: 'chat-report-message-option',
      })
    }

    toastService.showActionSheet({ title: 'خيارات الرسالة', options, anchor })
  }, [messages, user, setReplyingToMessage, handleDeleteMessage])

  const handleReactFromPicker = React.useCallback((msgId: string, emoji: string) => {
    handleReact(msgId, emoji)
  }, [handleReact])

  const [isListingBannerVisible, setIsListingBannerVisible] = React.useState(true)

  const listingId = room?.listing?.id
  const listingEntityType = room?.entityType
  const handleOpenListing = React.useCallback(() => {
    if (!listingId) return
    router.push(detailRoute(listingEntityType, listingId))
  }, [listingEntityType, listingId])

  const handleBlockOtherUser = React.useCallback(() => {
    if (!otherUserId || isBlockBusy) return
    toastService.confirm({
      title: BLOCK_CONFIRM_TITLE_AR,
      message: BLOCK_CONFIRM_MESSAGE_AR,
      intent: 'danger',
      confirmLabel: 'حظر',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setIsBlockBusy(true)
        try {
          await moderationApi.blockUser(otherUserId)
          setLocalBlockState('blocked')
          void queryClient.invalidateQueries({ queryKey: BLOCKED_USERS_QUERY_KEY })
          void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
          void queryClient.invalidateQueries({ queryKey: ['chat-messages', id] })
          toastService.show({ kind: 'success', title: 'تم حظر هذا المستخدم بنجاح' })
        } catch (err: unknown) {
          toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'block') })
        } finally {
          setIsBlockBusy(false)
        }
      },
    })
  }, [otherUserId, isBlockBusy, queryClient, id])

  const handleUnblockOtherUser = React.useCallback(async () => {
    if (!otherUserId || isBlockBusy) return
    setIsBlockBusy(true)
    try {
      await moderationApi.unblockUser(otherUserId)
      setLocalBlockState('unblocked')
      void queryClient.invalidateQueries({ queryKey: BLOCKED_USERS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
      await refetch()
      setLocalBlockState(null)
      toastService.show({ kind: 'success', title: 'تم إلغاء الحظر بنجاح' })
    } catch (err: unknown) {
      toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'unblock') })
    } finally {
      setIsBlockBusy(false)
    }
  }, [otherUserId, isBlockBusy, queryClient, refetch])

  const handleOpenModerationMenu = React.useCallback(() => {
    if (!otherUserId) return
    const options: ActionSheetOption[] = [
      {
        text: 'الإبلاغ عن المستخدم',
        icon: 'flag-outline',
        onPress: () => setReportTarget({ targetType: 'USER', targetId: otherUserId }),
        testID: 'chat-report-user-option',
      },
      effectiveBlockedByMe
        ? {
            text: 'إلغاء الحظر',
            icon: 'checkmark-circle-outline',
            onPress: () => {
              void handleUnblockOtherUser()
            },
            testID: 'chat-unblock-user-option',
          }
        : {
            text: 'حظر هذا المستخدم',
            icon: 'ban-outline',
            style: 'destructive',
            onPress: handleBlockOtherUser,
            testID: 'chat-block-user-option',
          },
    ]
    toastService.showActionSheet({ title: 'خيارات المحادثة', options })
  }, [otherUserId, effectiveBlockedByMe, handleBlockOtherUser, handleUnblockOtherUser])

  const headerActions = React.useMemo(() => {
    const actions: Array<{
      icon: 'pricetag-outline' | 'ellipsis-vertical'
      onPress: () => void
      accessibilityLabel: string
      testID: string
    }> = []
    if (listingId) {
      actions.push({
        icon: 'pricetag-outline',
        onPress: handleOpenListing,
        accessibilityLabel: 'عرض الإعلان',
        testID: 'chat-room-view-listing-btn',
      })
    }
    if (otherUserId) {
      actions.push({
        icon: 'ellipsis-vertical',
        onPress: handleOpenModerationMenu,
        accessibilityLabel: 'خيارات المحادثة',
        testID: 'chat-room-moderation-menu-btn',
      })
    }
    return actions
  }, [listingId, handleOpenListing, otherUserId, handleOpenModerationMenu])

  return (
    <View style={s.root}>
      <BrandBar
        testID="chat-room-nav-bar"
        start={
          <BrandHeaderButton
            testID="chat-room-nav-bar-back-btn"
            label="الرجوع"
            icon="arrow-forward-outline"
            glassSupport={glassSupport}
            onPress={() => router.back()}
          />
        }
        center={
          <ChatRoomNavTitle
            displayName={displayName}
            avatarUri={displayAvatar}
            isOnline={isOtherUserOnline}
            isTyping={isOtherUserTyping}
            onPress={() => {
              if (otherUser?.id) {
                router.push({ pathname: '/profile/[userId]', params: { userId: otherUser.id } })
              }
            }}
          />
        }
        end={headerActions.length > 0 ? headerActions.map((action) => (
          <BrandHeaderButton
            key={action.testID}
            testID={action.testID}
            label={action.accessibilityLabel}
            icon={action.icon}
            glassSupport={glassSupport}
            onPress={action.onPress}
          />
        )) : undefined}
      />
      <View style={{ height: barHeight }} />

      <ChatConnectionBanner message="لا يوجد اتصال، قد تفشل الرسائل ويمكنك إعادة المحاولة" />

      {room && bannerListing && isListingBannerVisible && (
        <ListingBanner
          listing={bannerListing}
          entityType={room.entityType}
          priceLoading={isBannerLoading}
          onPress={() => router.push(detailRoute(room.entityType, bannerListing.id))}
          onClose={() => setIsListingBannerVisible(false)}
        />
      )}

      {isLoading && messages.length === 0 ? (
        <ChatSkeleton />
      ) : isError && messages.length === 0 ? (
        (() => {
          const errorProps = getListErrorProps(error, 'تعذر تحميل الرسائل')
          return (
            <View style={s.emptyState} testID="chat-room-error-state">
              <View style={[s.emptyIconCircle, { backgroundColor: Colors.dangerBg }]}>
                <Ionicons
                  name={errorProps.icon as keyof typeof Ionicons.glyphMap}
                  size={40}
                  color={errorProps.iconColor}
                />
              </View>
              <Text style={s.emptyTitle}>{errorProps.title}</Text>
              <Text style={s.emptySub}>{errorProps.subtitle}</Text>
              <TouchableOpacity
                style={s.retryBtn}
                onPress={() => refetch()}
                disabled={isRefetching}
                activeOpacity={0.8}
                testID="chat-room-retry-btn"
                accessibilityRole="button"
                accessibilityLabel={errorProps.actionLabel}
              >
                {isRefetching ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={s.retryBtnText}>{errorProps.actionLabel}</Text>
                )}
              </TouchableOpacity>
            </View>
          )
        })()
      ) : messages.length === 0 ? (
        <View style={s.emptyState} testID="chat-room-empty-state">
          <View style={s.emptyIconCircle}>
            <Ionicons name="chatbubbles-outline" size={34} color={Colors.primaryStrong} />
          </View>
          <Text style={s.emptyTitle}>ابدأ المحادثة</Text>
          <Text style={s.emptySub} numberOfLines={2}>
            {room?.listing?.title
              ? `استفسر عن «${room.listing.title}» أو حدّد موعداً للمعاينة.`
              : 'استفسر عن الإعلان أو حدّد موعداً للمعاينة.'}
          </Text>
          {!effectiveContactUnavailable ? (
            <View style={s.quickRepliesRow}>
              {[
                'هل الإعلان ما زال متاحاً؟',
                'ما أقل سعر لديكم؟',
                'هل يمكن المعاينة اليوم؟',
              ].map((chip, idx) => (
                <TouchableOpacity
                  key={chip}
                  style={s.quickReplyChip}
                  onPress={() => handleTextChange(chip)}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel={chip}
                  testID={`chat-quick-reply-${idx}`}
                >
                  <Text style={s.quickReplyText}>{chip}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <>
          {(isError || isRefetchError) && messages.length > 0 ? (
            <View style={s.staleWrap} testID="chat-room-stale-banner">
              <StaleDataBanner onRetry={() => refetch()} isRefetching={isRefetching} />
            </View>
          ) : null}
          <FlashList
          ref={scrollRef}
          data={messages}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isMeasuredShortThread}
          bounces={!isMeasuredShortThread}
          alwaysBounceVertical={false}
          onLayout={(e) => {
            updateScrollOverflow(e.nativeEvent.layout.height, contentHeightRef.current)
          }}
          onContentSizeChange={(_w, h) => {
            updateScrollOverflow(listHeightRef.current, h)
          }}
          onLoad={handleInitialListLoad}
          maintainVisibleContentPosition={{
            autoscrollToBottomThreshold: 0.2,
            startRenderingFromBottom: true,
          }}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            isNearBottomRef.current = isScrollNearBottom(e.nativeEvent)
          }}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          onScrollBeginDrag={() => {
            setShowReactionPicker(false)
            setSelectedMsgId(null)
          }}
          onStartReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage()
          }}
          onStartReachedThreshold={0.5}
          ListHeaderComponent={
            isFetchingNextPage ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: 16 }} />
            ) : null
          }
          renderItem={({ item: msg, index }) => {
            const isOwn = msg.senderId === user?.id
            const currentDateLabel = getDateLabel(msg.createdAt)
            // Ascending order: previous message in time is index - 1
            const prevMessageTime = index > 0 ? messages[index - 1].createdAt : null
            const prevDateLabel = prevMessageTime ? getDateLabel(prevMessageTime) : null
            const showDateDivider = currentDateLabel !== prevDateLabel

            return (
              <View>
                {showDateDivider && (
                  <View style={s.dateDivider} testID="chat-date-divider">
                    <Text style={s.dateDividerTxt}>{currentDateLabel}</Text>
                  </View>
                )}
                <MessageBubble
                  msg={msg}
                  isOwn={isOwn}
                  isActiveReactMsgId={activeReactMsgId === msg.id}
                  onLongPress={handleSelectMessage}
                  onReact={handleReactFromPicker}
                  onRetry={handleRetry}
                  onRemoveFailed={handleRemoveFailedMessage}
                  onCancelUpload={handleCancelUpload}
                  onSwipeReply={(msgId) => {
                    const found = messages.find(m => m.id === msgId)
                    if (found) setReplyingToMessage(found)
                  }}
                />
              </View>
            )
          }}
        />
        </>
      )}

      {effectiveContactUnavailable ? (
        <ChatBlockedBanner
          blockedByMe={effectiveBlockedByMe}
          insetsBottom={insets.bottom}
          isUnblocking={isBlockBusy}
          onUnblock={effectiveBlockedByMe ? () => { void handleUnblockOtherUser() } : undefined}
        />
      ) : (
        <KeyboardAvoidingView
          testID="chat-keyboard-avoiding-view"
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          <View style={s.inputContainer}>
            <ChatInput
              msgText={msgText}
              onChangeText={handleTextChange}
              onSend={handleSend}
              insetsBottom={insets.bottom}
              replyPreview={
                replyingToMessage
                  ? {
                      senderLabel:
                        replyingToMessage.senderId === user?.id ? 'أنت' : displayName,
                      quoteText: getReplyQuoteForMessage(replyingToMessage),
                      onCancel: () => setReplyingToMessage(null),
                    }
                  : null
              }
            />
          </View>
        </KeyboardAvoidingView>
      )}

      <ReactionPicker
        isVisible={showReactionPicker}
        selectedMsgId={selectedMsgId}
        onReact={handleReactFromPicker}
        onDismiss={() => {
          setShowReactionPicker(false)
          setSelectedMsgId(null)
        }}
      />

      <ReportSheet
        visible={reportTarget !== null}
        targetType={reportTarget?.targetType ?? 'USER'}
        targetId={reportTarget?.targetId ?? ''}
        onClose={() => setReportTarget(null)}
      />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.slateTintBg },
  content: { paddingVertical: 16 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emptyIconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primarySoft12, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontFamily: 'Almarai_800ExtraBold', fontSize: 18, lineHeight: 26, color: Colors.primaryDeep, marginBottom: 6 },
  emptySub: { fontFamily: 'Almarai_400Regular', fontSize: 14, lineHeight: 20, color: Colors.textMuted, textAlign: 'center', marginBottom: 16 },
  quickRepliesRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  quickReplyChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickReplyText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primaryStrong,
  },
  dateDivider: { alignItems: 'center', marginVertical: 20 },
  dateDividerTxt: {
    backgroundColor: Colors.scrimDark05, color: Colors.textMuted,
    fontFamily: 'Almarai_700Bold',  fontSize: 11,
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, overflow: 'hidden',
  },
  inputContainer: {
    backgroundColor: Colors.transparent,
  },
  staleWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  retryBtn: {
    marginTop: 16,
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.white,
  },
})
