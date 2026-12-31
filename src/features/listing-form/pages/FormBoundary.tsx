import { Component, type ErrorInfo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Stack, type Href } from 'expo-router'
import { ListingStates } from '../../../components/states/ListingStates'
import { logWarn } from '../../../utils/safeLog'
import { leaveTo } from './EditGate'

interface FormBoundaryProps {
  /** Where leaving goes when nothing is behind the page. */
  fallbackHref: Href
  /** What became of the user's words, under the title. */
  reassurance: string
  children: ReactNode
}

/** Stands in place of a form that failed to draw, with a way to try again or leave. */
export class FormBoundary extends Component<FormBoundaryProps, { hasFailed: boolean }> {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    logWarn('FormBoundary', error)
    logWarn('FormBoundary:stack', info.componentStack)
  }

  private retry = () => this.setState({ hasFailed: false })

  render() {
    if (!this.state.hasFailed) return this.props.children
    return (
      <View style={s.fill}>
        <Stack.Screen options={{ headerShown: false }} />
        <ListingStates
          kind="error"
          title="حصل خطأ"
          subtitle={this.props.reassurance}
          onRetry={this.retry}
          onBack={leaveTo(this.props.fallbackHref)}
        />
      </View>
    )
  }
}

export const DRAFT_KEPT = 'اللي كتبته محفوظ في المسودة. أعد المحاولة.'
export const AD_UNCHANGED = 'إعلانك المنشور ما تغيّر. أعد المحاولة.'

const s = StyleSheet.create({ fill: { flex: 1 } })
