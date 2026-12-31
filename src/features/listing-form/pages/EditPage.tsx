import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { getCardModel } from '../../../components/cards/model/cardModel'
import { useWizardExitGuard } from '../../../hooks/useWizardExitGuard'
import { parseEditStartStep } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import type { ListingForm } from '../../../store/listingDraftStore'
import { toastService } from '../../../store/toastStore'
import { FormProvider, useErrorsStore, type ErrorsStore } from '../form/context'
import { editBinding } from '../save/binding'
import { changedSteps } from '../save/changes'
import { editTarget } from '../save/targets'
import { useSaveListing, type SavedListing } from '../save/useSaveListing'
import type { ListingSection } from '../section'
import { FormButton } from '../ui/FormButton'
import { PreviewSheet } from '../ui/PreviewSheet'
import { UploadOverlay } from '../ui/UploadOverlay'
import { validateStep } from '../validateStep'
import { EditGate, leaveTo } from './EditGate'
import { EditHub } from './EditHub'
import { AD_UNCHANGED, FormBoundary } from './FormBoundary'
import { FormPage } from './FormPage'
import { PublishedPage } from './PublishedPage'
import { StepSection } from './StepSection'

/** The edit of one of a section's published ads. */
export function EditPage<Form extends ListingForm>(props: { section: ListingSection<Form> }) {
  return (
    <FormBoundary fallbackHref={props.section.routes.browse} reassurance={AD_UNCHANGED}>
      <Editing {...props} />
    </FormBoundary>
  )
}

function Editing<Form extends ListingForm>({ section }: { section: ListingSection<Form> }) {
  const params = useLocalSearchParams<{ id?: string; step?: string }>()
  const id = params.id?.trim() ?? ''
  const errors = useErrorsStore()
  const open = section.edit((state) => state.open)
  const isOpen = section.edit((state) => id !== '' && state.listingId === id)
  useEffect(() => () => section.edit.getState().close(), [section])

  return (
    <EditGate
      id={id}
      section={section.entityType}
      fetch={section.api.read}
      open={open}
      isOpen={isOpen}
      fallbackHref={section.routes.browse}
    >
      <FormProvider binding={editBinding(section.edit)} errors={errors}>
        <Editor section={section} errors={errors} startsAtPhotos={parseEditStartStep(params.step) === 'images'} />
      </FormProvider>
    </EditGate>
  )
}

interface EditorProps<Form extends ListingForm> {
  section: ListingSection<Form>
  errors: ErrorsStore
  startsAtPhotos: boolean
}

/** Which section is open, saving, and leaving. */
function useEditor<Form extends ListingForm>({ section, errors, startsAtPhotos }: EditorProps<Form>) {
  const { edit, definition, steps, routes } = section
  const [open, setOpen] = useState<number | null>(() =>
    startsAtPhotos ? steps.findIndex((step) => step.isPhotos) + 1 : null,
  )
  const [saved, setSaved] = useState<SavedListing | null>(null)
  const isDirty = edit((state) => changedSteps(state.formData, state.opened, definition).length > 0)
  const openSection = (number: number) => {
    errors.getState().show({})
    setOpen(number)
  }
  const { save, isSubmitting, sending } = useSaveListing(section, editTarget(section), {
    onFieldErrors: (fieldErrors, step) => {
      if (step !== null) setOpen(step)
      errors.getState().show(fieldErrors)
    },
    onSaved: setSaved,
  })
  /** Back leaves the section whatever it holds; "تم" and saving are where it is checked. */
  const leave = () => {
    errors.getState().show({})
    setOpen(null)
  }
  const done = () => {
    if (open === null) return
    const check = validateStep(definition, open, edit.getState().formData)
    errors.getState().show(check.errors)
    if (check.isValid) setOpen(null)
  }
  const { handleBack } = useWizardExitGuard({
    currentStep: open === null ? 1 : 2,
    isEditMode: true,
    hasData: false,
    isDirty,
    isSubmitting,
    isPublished: saved !== null,
    onPrevStep: leave,
    onExit: leaveTo(routes.browse),
  })
  return { open, openSection, done, saved, save, isSubmitting, sending, handleBack }
}

function Editor<Form extends ListingForm>(props: EditorProps<Form>) {
  const { section } = props
  const editor = useEditor(props)
  const { open } = editor

  if (editor.saved) return <PublishedPage section={section} saved={editor.saved} />
  if (open === null) return <Hub section={section} editor={editor} />
  return (
    <FormPage
      title={section.steps[open - 1].title}
      onBack={editor.handleBack}
      scrollKey={open}
      footer={<FormButton testID="edit-section-done" title="تم" onPress={editor.done} grow />}
    >
      {(scrollTo) => (
        <StepSection number={open} step={section.steps[open - 1]} required={section.required} scrollTo={scrollTo} />
      )}
    </FormPage>
  )
}

const confirmRevert = (onConfirm: () => void) =>
  toastService.confirm({
    title: 'ترجّع الإعلان مثل ما كان؟',
    message: 'بتنلغي كل التعديلات اللي ما حفظتها.',
    intent: 'danger',
    confirmLabel: 'ارجع للأصل',
    cancelLabel: 'لا، خليها',
    onConfirm,
  })

interface HubProps<Form extends ListingForm> {
  section: ListingSection<Form>
  editor: ReturnType<typeof useEditor<Form>>
}

/** The hub reads the whole ad, so only it draws again for any change. */
function Hub<Form extends ListingForm>({ section, editor }: HubProps<Form>) {
  const form = section.edit((state) => state.formData)
  const opened = section.edit((state) => state.opened)
  const status = section.edit((state) => state.statusLabel)
  const listingId = section.edit((state) => state.listingId)
  const seller = useAuthStore((state) => state.user)
  const [isPreviewing, setPreviewing] = useState(false)
  const item = section.preview(form, seller, listingId)
  const { title, priceLabel } = getCardModel(item)
  const photos = form.images.map((photo) => photo.uri)
  const cover = section.cover ? section.cover(form) : photos[0]

  return (
    <>
      <EditHub
        title={section.words.editTitle}
        ad={{
          title,
          priceLabel,
          status,
          image: cover ? { uri: cover } : section.art.placeholder,
        }}
        steps={section.steps}
        values={form}
        photos={photos}
        changed={changedSteps(form, opened, section.definition)}
        isSubmitting={editor.isSubmitting}
        previewLabel={section.words.preview}
        onBack={editor.handleBack}
        onOpen={editor.openSection}
        onPreview={() => setPreviewing(true)}
        onRevert={() => confirmRevert(() => section.edit.getState().revert())}
        onSave={editor.save}
      />
      {editor.sending ? <UploadOverlay upload={editor.sending} photos={photos} /> : null}
      <PreviewSheet item={item} title={section.words.previewTitle} isOpen={isPreviewing} onClose={() => setPreviewing(false)} />
    </>
  )
}
