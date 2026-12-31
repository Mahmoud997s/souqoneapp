import fs from 'fs'
import path from 'path'
import axios, { AxiosError } from 'axios'
import { showPublishErrorDialog } from '../utils/publishErrorDialog'
import { toastService } from '../store/toastStore'

jest.mock('../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
    hide: jest.fn(),
  },
}))

describe('1.8 Offline Publish Error Dialog & Unwrapped uploadErr (D-327)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('showPublishErrorDialog', () => {
    it('shows offline dialog with retry button on ERR_NETWORK and calls onRetry when pressed', () => {
      const err = new AxiosError('Network Error', 'ERR_NETWORK')
      const onRetry = jest.fn()

      showPublishErrorDialog({
        error: err,
        fallbackMessage: 'تعذر نشر الإعلان، يرجى التحقق من المدخلات',
        onRetry,
      })

      expect(toastService.confirm).toHaveBeenCalledTimes(1)
      const config = (toastService.confirm as jest.Mock).mock.calls[0][0]
      expect(config.title).toBe('لا يوجد اتصال')
      expect(config.message).not.toContain('يرجى التحقق من المدخلات')
      expect(config.confirmLabel).toBe('إعادة المحاولة')

      config.onConfirm()
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('shows offline alert without retry button when onRetry is omitted', () => {
      const err = new AxiosError('Network Error', 'ERR_NETWORK')

      showPublishErrorDialog({
        error: err,
        fallbackMessage: 'تعذر نشر الإعلان',
      })

      expect(toastService.confirm).not.toHaveBeenCalled()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'error',
        title: expect.any(String),
        dedupeKey: 'network-offline',
      })
    })

    it('shows timeout dialog WITHOUT retry button or auto-retry even when onRetry is provided', () => {
      const timeoutErr = new AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED')
      const onRetry = jest.fn()

      showPublishErrorDialog({
        error: timeoutErr,
        fallbackMessage: 'تعذر نشر الإعلان',
        onRetry,
      })

      expect(toastService.confirm).not.toHaveBeenCalled()
      expect(onRetry).not.toHaveBeenCalled()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'error',
        title: expect.any(String),
        dedupeKey: 'network-offline',
      })

      jest.clearAllMocks()
      const etimedoutErr = new AxiosError('connect ETIMEDOUT', 'ETIMEDOUT')
      showPublishErrorDialog({
        error: etimedoutErr,
        fallbackMessage: 'تعذر نشر الإعلان',
        onRetry,
      })
      expect(toastService.confirm).not.toHaveBeenCalled()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'error',
        title: expect.any(String),
        dedupeKey: 'network-offline',
      })
    })

    it('delegates 400 / 409 / 429 / 500 errors to showErrorDialog with red error icon', () => {
      for (const status of [400, 409, 429, 500]) {
        jest.clearAllMocks()
        const err = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
          status,
          data: { message: `خطأ ${status}` },
        } as any)

        showPublishErrorDialog({
          error: err,
          fallbackMessage: 'تعذر نشر الإعلان',
          onRetry: jest.fn(),
        })

        expect(toastService.confirm).not.toHaveBeenCalled()
        expect(toastService.show).toHaveBeenCalledWith(
          expect.objectContaining({
            kind: 'error',
            title: expect.any(String),
          })
        )
      }
    })
  })

  describe('The publish screens wiring & unwrapped uploadErr contract', () => {
    const root = path.resolve(__dirname, '../..')

    it('unwraps uploadErr in services/new.tsx', () => {
      const files = [
        'app/services/new.tsx',
      ]
      for (const rel of files) {
        const src = fs.readFileSync(path.join(root, rel), 'utf8')
        expect(src).not.toMatch(/throw new Error\(serverMsg/)
      }
    })

    it('wires showPublishErrorDialog and useRef double-tap lock in every publish screen', () => {
      const screens = [
        'app/parts/new.tsx',
        'src/features/listing-form/save/useSaveListing.ts',
        'app/services/new.tsx',
        'app/equipment/operators/add.tsx',
        'app/equipment/operators/edit/[id].tsx',
      ]
      for (const rel of screens) {
        const src = fs.readFileSync(path.join(root, rel), 'utf8')
        expect(src).toMatch(/showPublishErrorDialog|handlePublishMutationError/)
        expect(src).toMatch(/useRef<boolean>\(false\)|useRef\(false\)/)
      }

      // parts/new.tsx must no longer bypass showPublishErrorDialog with generic input error alert
      const partsSrc = fs.readFileSync(path.join(root, 'app/parts/new.tsx'), 'utf8')
      expect(partsSrc).not.toMatch(/dialogService\.alert\('خطأ',\s*Array\.isArray\(msg\)/)
    })
  })
})
