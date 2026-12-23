import React from 'react'
import { useToastStore } from '../../store/toastStore'
import {
  FeedbackOverlayHost,
} from './ToastOverlayHost'

export function GlobalToast() {
  const hasModalHost = useToastStore((s) => s.modalHostIds.length > 0)
  if (hasModalHost) {
    return null
  }
  return <FeedbackOverlayHost />
}
