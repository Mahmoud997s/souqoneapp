import { memo, useEffect, useRef } from 'react'
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { Spacing } from '../../../constants/spacing'
import { FormCard } from '../ui/FormCard'
import { Headline } from '../ui/Headline'
import { useFieldError, useForm } from './context'
import type { Block, Card, Field, FormStep, FormValues } from './types'
import { ValueFieldView } from './ValueFieldView'

const namesOf = (block: Block): readonly string[] => {
  if (block.kind === 'card') return block.fields.flatMap(namesOf)
  return block.kind === 'own' ? block.names : [block.name]
}

const textOf = (text: string | ((values: FormValues) => string) | undefined, values: FormValues) =>
  typeof text === 'function' ? text(values) : text

const keyOf = (block: Block): string => (block.kind === 'card' ? block.id : namesOf(block)[0])

const isShown = (block: Block, values: FormValues) => !block.when || block.when(values)

/** All that decides what a step draws, so that typing in a field leaves the step itself alone. */
function shapeOf(step: FormStep, required: readonly string[], values: FormValues) {
  const blocks = step.blocks.map((block) => {
    if (block.kind !== 'card') return [isShown(block, values)]
    return [isShown(block, values), textOf(block.title, values), textOf(block.note, values), block.fields.map((f) => isShown(f, values))]
  })
  return JSON.stringify([step.headline(values), required, blocks])
}

interface StepViewProps {
  step: FormStep
  /** The fields that must be filled, as the values stand. */
  required: (values: FormValues) => readonly string[]
  /** Where the first field that is wrong stands, from the top of the step. */
  onFirstError: (y: number) => void
}

/** Draws again only when what the step shows changes, not when the page around it does. */
export const StepView = memo(function StepView({ step, required, onFirstError }: StepViewProps) {
  const { binding, errors } = useForm()
  binding.useValue((values) => shapeOf(step, required(values), values))
  const values = binding.getValues()
  const needed = required(values)
  const tops = useRef(new Map<string, number>())

  useEffect(
    () =>
      errors.subscribe((state, previous) => {
        if (state.shown === previous.shown) return
        const wrong = step.blocks.find((block) => namesOf(block).some((name) => state.errors[name]))
        if (wrong) onFirstError(tops.current.get(keyOf(wrong)) ?? 0)
      }),
    [errors, step, onFirstError],
  )

  const keep = (key: string) => (event: LayoutChangeEvent) => tops.current.set(key, event.nativeEvent.layout.y)

  return (
    <View style={s.step}>
      <Headline {...step.headline(values)} />
      {step.blocks.filter((block) => isShown(block, values)).map((block) => (
        <View key={keyOf(block)} onLayout={keep(keyOf(block))}>
          {block.kind === 'card' ? (
            <CardView card={block} values={values} required={needed} />
          ) : (
            <FieldView field={block} required={needed} />
          )}
        </View>
      ))}
    </View>
  )
})

function CardView({ card, values, required }: { card: Card; values: FormValues; required: readonly string[] }) {
  const error = useFieldError(namesOf(card))
  return (
    <FormCard
      id={card.id}
      icon={card.icon}
      title={textOf(card.title, values) ?? ''}
      note={textOf(card.note, values)}
      folded={card.folded}
      hasError={Boolean(error)}
    >
      {card.fields.filter((field) => isShown(field, values)).map((field) => (
        <FieldView key={namesOf(field)[0]} field={field} required={required} />
      ))}
    </FormCard>
  )
}

function FieldView({ field, required }: { field: Field; required: readonly string[] }) {
  if (field.kind === 'own') return <>{field.render()}</>
  return <ValueFieldView field={field} isRequired={required.includes(field.name)} />
}

const s = StyleSheet.create({
  step: { gap: Spacing.space3 },
})
