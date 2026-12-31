import { memo, useEffect, useRef } from 'react'
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormCard } from '../ui/FormCard'
import { Headline } from '../ui/Headline'
import { useFieldError, useForm } from './context'
import { isShown, namesOf } from './fields'
import { FocusChain } from './focusChain'
import type { Block, Card, Field, FormStep, FormValues } from './types'
import { ValueFieldView } from './ValueFieldView'

const textOf = (text: string | ((values: FormValues) => string) | undefined, values: FormValues) =>
  typeof text === 'function' ? text(values) : text

const keyOf = (block: Block): string => (block.kind === 'card' ? block.id : namesOf(block)[0])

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
    <FocusChain order={writtenNames(step, values)}>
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
    </FocusChain>
  )
})

/** The shown fields a user writes into with the keyboard, top to bottom. */
function writtenNames(step: FormStep, values: FormValues): string[] {
  return step.blocks
    .filter((block) => isShown(block, values))
    .flatMap((block) => (block.kind === 'card' ? block.fields.filter((field) => isShown(field, values)) : [block]))
    .flatMap((field) => (field.kind === 'text' || field.kind === 'number' ? [field.name] : []))
}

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
      {rowsOf(card.fields.filter((field) => isShown(field, values))).map((row) => (
        <Row key={namesOf(row[0])[0]} fields={row} required={required} />
      ))}
    </FormCard>
  )
}

/** Each field on its own row, but for two halves that follow each other. */
function rowsOf(fields: readonly Field[]): Field[][] {
  const rows: Field[][] = []
  for (const field of fields) {
    const last = rows[rows.length - 1]
    if (isHalf(field) && last?.length === 1 && isHalf(last[0])) last.push(field)
    else rows.push([field])
  }
  return rows
}

const isHalf = (field: Field) => field.kind !== 'own' && Boolean(field.half)

function Row({ fields, required }: { fields: Field[]; required: readonly string[] }) {
  const [first] = fields
  const views = fields.map((field) =>
    isHalf(field) ? (
      <View key={namesOf(field)[0]} style={s.half}>
        <FieldView field={field} required={required} />
      </View>
    ) : (
      <FieldView key={namesOf(field)[0]} field={field} required={required} />
    ),
  )
  return (
    <>
      {first.kind !== 'own' && first.ruled ? <View style={s.rule} /> : null}
      {isHalf(first) ? (
        <View style={s.halves}>
          {views}
          {/* A half left alone keeps its width. */}
          {fields.length === 1 ? <View style={s.half} /> : null}
        </View>
      ) : (
        views
      )}
    </>
  )
}

function FieldView({ field, required }: { field: Field; required: readonly string[] }) {
  if (field.kind === 'own') return <>{field.render()}</>
  return <ValueFieldView field={field} isRequired={required.includes(field.name)} />
}

const s = StyleSheet.create({
  step: { gap: Spacing.space3 },
  halves: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, minWidth: 0 },
  rule: { height: 1, backgroundColor: Colors.cardDivider },
})
