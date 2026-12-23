import { getApiErrorStatus, getApiFieldErrors, hasApiFieldError, isOptimisticLockError } from '../apiError'

describe('apiError typed readers', () => {
  const imagesRequired = {
    response: {
      status: 400,
      data: { statusCode: 400, message: 'x', fieldErrors: [{ field: 'images', code: 'REQUIRED' }] },
    },
  }

  it('reads status and fieldErrors from a server 400', () => {
    expect(getApiErrorStatus(imagesRequired)).toBe(400)
    expect(getApiFieldErrors(imagesRequired)).toEqual([{ field: 'images', code: 'REQUIRED' }])
    expect(hasApiFieldError(imagesRequired, 'images', 'REQUIRED')).toBe(true)
    expect(hasApiFieldError(imagesRequired, 'title', 'REQUIRED')).toBe(false)
  })

  it('needs status 400 for a field error match', () => {
    const conflict = { response: { status: 409, data: imagesRequired.response.data } }
    expect(hasApiFieldError(conflict, 'images', 'REQUIRED')).toBe(false)
  })

  it('calls only a 409 an edit conflict', () => {
    expect(isOptimisticLockError({ response: { status: 409 } })).toBe(true)
    expect(isOptimisticLockError(imagesRequired)).toBe(false)
    expect(isOptimisticLockError(new Error('network'))).toBe(false)
  })

  it('ignores the old object-map shape and malformed entries', () => {
    const objectMap = { response: { status: 400, data: { fieldErrors: { images: 'REQUIRED' } } } }
    expect(getApiFieldErrors(objectMap)).toEqual([])
    const malformed = {
      response: { status: 400, data: { fieldErrors: [{ field: 'images' }, { code: 'REQUIRED' }, null, 'images'] } },
    }
    expect(getApiFieldErrors(malformed)).toEqual([])
  })

  it('returns nothing for errors without a response', () => {
    for (const err of [undefined, null, 'boom', new Error('network'), { response: null }, { response: 'x' }]) {
      expect(getApiErrorStatus(err)).toBeUndefined()
      expect(getApiFieldErrors(err)).toEqual([])
    }
    expect(getApiErrorStatus({ response: { status: '400' } })).toBeUndefined()
  })
})
