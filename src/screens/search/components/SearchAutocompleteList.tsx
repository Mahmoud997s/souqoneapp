import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Radius } from '../../../constants/radius'
import { RTLText } from '../../../constants/rtl'
import { getListErrorProps } from '../../../utils/getListErrorProps'
import { createShadow } from '../../../constants/shadows'

export const AUTOCOMPLETE_LOADING_LABEL = 'جاري البحث عن اقتراحات...'
/** Minimum height of a suggestion row and of the loading row (D-451 §3). */
export const AUTOCOMPLETE_ROW_MIN_HEIGHT = 48

interface SearchAutocompleteListProps {
  suggestions: string[]
  onSelectSuggestion: (term: string) => void
  isError?: boolean
  error?: unknown
  onRetry?: () => void | Promise<unknown>
  isRetrying?: boolean
  /** True while suggestions are being fetched and none are cached yet: shows the loading row. */
  isLoading?: boolean
}

export const SearchAutocompleteList = React.memo(function SearchAutocompleteList({
  suggestions,
  onSelectSuggestion,
  isError = false,
  error,
  onRetry,
  isRetrying = false,
  isLoading = false,
}: SearchAutocompleteListProps) {
  if (!suggestions || suggestions.length === 0) {
    if (isLoading && !isError) {
      return (
        <View style={s.container} testID="search-autocomplete-loading">
          <View
            testID="search-autocomplete-loading-row"
            style={s.loadingRow}
            accessibilityRole="progressbar"
            accessibilityLabel={AUTOCOMPLETE_LOADING_LABEL}
          >
            <ActivityIndicator testID="search-autocomplete-loading-spinner" size="small" color={Colors.primary} />
            <Text style={s.loadingText} numberOfLines={1}>
              {AUTOCOMPLETE_LOADING_LABEL}
            </Text>
          </View>
        </View>
      )
    }
    if (!isError) return null

    const errorProps = getListErrorProps(error, 'تعذر جلب اقتراحات البحث')
    return (
      <View style={s.container} testID="search-autocomplete-error">
        <View style={s.errorRow}>
          <Ionicons
            name={errorProps.icon as keyof typeof Ionicons.glyphMap}
            size={18}
            color={errorProps.iconColor}
          />
          <View style={s.errorTextWrap}>
            <Text style={s.errorTitle}>{errorProps.title}</Text>
            <Text style={s.errorSubtitle} numberOfLines={2}>
              {errorProps.subtitle}
            </Text>
          </View>
          {onRetry ? (
            <TouchableOpacity
              testID="search-autocomplete-retry-btn"
              style={s.retryBtn}
              onPress={() => onRetry()}
              disabled={isRetrying}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={errorProps.actionLabel}
            >
              {isRetrying ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={s.retryBtnText}>{errorProps.actionLabel}</Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    )
  }

  return (
    <View style={s.container}>
      <FlatList
        showsVerticalScrollIndicator={false}
        data={suggestions}
        keyExtractor={(item, index) => `${typeof item === 'string' ? item : (item as any)?.id || index}-${index}`}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const label = typeof item === 'string' ? item : (item as any)?.title || ''
          return (
            <TouchableOpacity
              testID="search-autocomplete-row"
              style={s.row}
              onPress={() => onSelectSuggestion(label)}
              activeOpacity={0.65}
            >
              <View style={s.textRow}>
                <Ionicons name="search-outline" size={16} color={Colors.textMuted} style={s.icon} />
                <Text testID="search-autocomplete-text" style={s.text} numberOfLines={1}>
                  {label}
                </Text>
              </View>
              <Ionicons name="arrow-back-outline" size={15} color={Colors.textMuted} />
            </TouchableOpacity>
          )
        }}
      />
    </View>
  )
})

const s = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slateBorder,
    maxHeight: 260,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 3, opacity: 0.08, radius: 5, elevation: 3, tintAndroid: true }),
    zIndex: 99,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: AUTOCOMPLETE_ROW_MIN_HEIGHT,
    paddingHorizontal: Spacing.space4,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slateSurface,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: AUTOCOMPLETE_ROW_MIN_HEIGHT,
    paddingHorizontal: Spacing.space4,
  },
  loadingText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.slateSecondary,
    flex: 1,
    ...RTLText,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.text,
    ...RTLText,
    flex: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space3,
  },
  errorTextWrap: {
    flex: 1,
    gap: 2,
  },
  errorTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  errorSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  retryBtn: {
    minHeight: 40,
    minWidth: 88,
    paddingHorizontal: Spacing.space3,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 17,
    color: Colors.white,
  },
})
