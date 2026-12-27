import { useEffect, useMemo, useRef, useState } from 'react'
import { runOnJS } from 'react-native-reanimated'
import { useMayMove, useWhile, type PartOnScreen } from '../../../components/ui/motion/useWhile'

const TYPE_MS = 60
const ERASE_MS = 30
const FULL_LINE_MS = 1500
const NEXT_LINE_MS = 300

/** A letter and its marks are one step. */
export const lettersOf = (line: string): string[] => line.match(/.\p{M}*/gu) ?? []

interface Step {
  line: number
  letters: number
  isErasing: boolean
}
const START: Step = { line: 0, letters: 0, isErasing: false }

/** The step after this one, and how long it stays. */
export function nextStep({ line, letters, isErasing }: Step, lines: readonly string[][]): { step: Step; ms: number } {
  if (!isErasing) {
    const written = letters + 1
    const isFull = written >= lines[line].length
    return { step: { line, letters: written, isErasing: isFull }, ms: isFull ? FULL_LINE_MS : TYPE_MS }
  }
  if (letters > 1) return { step: { line, letters: letters - 1, isErasing }, ms: ERASE_MS }
  return { step: { line: (line + 1) % lines.length, letters: 0, isErasing: false }, ms: NEXT_LINE_MS }
}

/**
 * The lines the search bar writes by itself, a letter at a time. It rests while nobody can see it, and goes on from
 * where it was. The timer runs in JavaScript because the words change; only the hint itself is drawn again.
 */
export function useTypingHint(sentences: readonly string[], onScreen: PartOnScreen): string {
  const lines = useMemo(() => sentences.map(lettersOf), [sentences])
  const [step, setStep] = useState(START)
  const [isMoving, setMoving] = useState(false)
  useWhile(
    useMayMove(onScreen),
    () => {
      'worklet'
      runOnJS(setMoving)(true)
    },
    () => {
      'worklet'
      runOnJS(setMoving)(false)
    },
  )

  const stays = useRef(NEXT_LINE_MS)
  useEffect(() => {
    if (!isMoving) return
    const timer = setTimeout(() => {
      const next = nextStep(step, lines)
      stays.current = next.ms
      setStep(next.step)
    }, stays.current)
    return () => clearTimeout(timer)
  }, [isMoving, step, lines])

  return lines[step.line].slice(0, step.letters).join('')
}
