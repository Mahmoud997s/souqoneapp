/**
 * Shared helpers for the card wrapper contract specs.
 *
 * The specs replace ListingCardBase with a stub that records its props into `capturedCalls`;
 * `capture` renders a wrapper and returns what that wrapper handed to ListingCardBase.
 */
import React from 'react'
import { render, screen } from '@testing-library/react-native'

export const capturedCalls: Record<string, unknown>[] = []

/** Stub for `ListingCardBase`: records props and renders custom badges so their text is visible. */
export function ListingCardBaseStub(props: Record<string, unknown>) {
  const { View } = require('react-native') as typeof import('react-native')
  capturedCalls.push(props)
  return React.createElement(View, null, (props.customBadges as React.ReactNode) ?? null)
}

type Json = null | string | number | boolean | Json[] | { [key: string]: Json }

function collectText(node: unknown): string[] {
  if (node == null) return []
  if (typeof node === 'string') return [node]
  if (Array.isArray(node)) return node.flatMap(collectText)
  return collectText((node as { children?: unknown }).children)
}

function plain(value: unknown): Json {
  if (value === undefined) return '[undefined]'
  if (value === null) return null
  if (typeof value === 'function') return '[fn]'
  if (React.isValidElement(value)) return '[element]'
  if (Array.isArray(value)) return value.map(plain)
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, plain(v)]),
    )
  }
  return value as Json
}

export async function capture(element: React.ReactElement) {
  capturedCalls.length = 0
  await render(element)
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  const { item: _item, ...rest } = props as { item?: unknown }
  return { props: plain(rest), customBadgeTexts: collectText(screen.toJSON()) }
}

export const noop = () => undefined

export const img = (n: number) => Array.from({ length: n }, (_, i) => `https://img.test/${i}.jpg`)
