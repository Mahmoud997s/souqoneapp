import { renderHook } from '@testing-library/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCarWizardStore } from '../carWizardStore'
import { useBusWizardStore } from '../busWizardStore'
import { useEquipmentWizardStore } from '../equipmentWizardStore'
import { usePartWizardStore } from '../partWizardStore'
import { useServiceWizardStore } from '../serviceWizardStore'
import { useEndEditOnLeave } from '../draftAside'

const sections = [
  {
    name: 'cars',
    key: 'car-wizard-storage',
    store: useCarWizardStore,
    write: (title: string) => useCarWizardStore.getState().updateField('title', title),
    edit: () => useCarWizardStore.getState().setEditMode('car-9', { title: 'إعلان منشور' }),
    title: () => useCarWizardStore.getState().formData.title,
    reset: () => useCarWizardStore.getState().resetForm(),
  },
  {
    name: 'buses',
    key: 'bus-wizard-storage',
    store: useBusWizardStore,
    write: (title: string) => useBusWizardStore.getState().setData({ title }),
    edit: () => useBusWizardStore.getState().setEditMode('bus-9', { title: 'إعلان منشور' }),
    title: () => useBusWizardStore.getState().data.title,
    reset: () => useBusWizardStore.getState().reset(),
  },
  {
    name: 'equipment',
    key: 'souqone_equipment_wizard_draft',
    store: useEquipmentWizardStore,
    write: (title: string) => useEquipmentWizardStore.getState().setFormField('title', title),
    edit: () => useEquipmentWizardStore.getState().initEditMode({ id: 'eq-9', title: 'إعلان منشور', images: [] }),
    title: () => useEquipmentWizardStore.getState().formData.title,
    reset: () => useEquipmentWizardStore.getState().resetDraft(),
  },
  {
    name: 'parts',
    key: 'part-wizard-draft',
    store: usePartWizardStore,
    write: (title: string) => usePartWizardStore.getState().setField('title', title),
    edit: () => usePartWizardStore.getState().setEditMode('part-9', { title: 'إعلان منشور' }),
    title: () => usePartWizardStore.getState().formData.title,
    reset: () => usePartWizardStore.getState().reset(),
  },
  {
    name: 'services',
    key: 'service-wizard-draft',
    store: useServiceWizardStore,
    write: (title: string) => useServiceWizardStore.getState().setField('title', title),
    edit: () => useServiceWizardStore.getState().setEditMode('srv-9', { title: 'إعلان منشور' }),
    title: () => useServiceWizardStore.getState().formData.title,
    reset: () => useServiceWizardStore.getState().reset(),
  },
]

const savedOnDevice = async (key: string) => (await AsyncStorage.getItem(key)) ?? ''

describe.each(sections)('the $name draft while an ad is edited', ({ key, store, write, edit, title, reset }) => {
  beforeEach(async () => {
    store.setState({ asideDraft: null })
    reset()
    await AsyncStorage.clear()
    write('مسودتي')
  })

  it('stays the one saved on the device', async () => {
    edit()
    write('تعديل على المنشور')

    expect(await savedOnDevice(key)).toContain('مسودتي')
    expect(await savedOnDevice(key)).not.toContain('المنشور')
  })

  it.each([
    ['the form is reset after saving', () => reset()],
    ['the screen is left', () => store.getState().endEdit()],
  ])('comes back when %s, even after a second edit', (_case, finish) => {
    edit()
    edit()
    finish()

    expect(title()).toBe('مسودتي')
  })

  it('is still cleared by a reset outside an edit', () => {
    reset()

    expect(title()).toBe('')
  })

  it('does not lend its title to the edited ad', () => {
    edit()

    expect(title()).toBe('إعلان منشور')
  })
})

describe('useEndEditOnLeave', () => {
  it('ends the edit when the form screen goes away', async () => {
    useCarWizardStore.getState().setEditMode('car-9', { title: 'إعلان منشور' })
    const screen = await renderHook(() => useEndEditOnLeave(useCarWizardStore))
    expect(useCarWizardStore.getState().formData.editMode).toBe(true)

    await screen.unmount()

    expect(useCarWizardStore.getState().formData.editMode).toBeFalsy()
  })
})
