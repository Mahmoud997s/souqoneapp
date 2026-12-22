import { decodeSearchParam, toSingleString } from '../routeParams';

describe('toSingleString', () => {
  it('returns trimmed string for non-empty string values', () => {
    expect(toSingleString('Toyota')).toBe('Toyota');
    expect(toSingleString('  Nissan  ')).toBe('Nissan');
  });

  it('returns undefined for empty and whitespace-only strings', () => {
    expect(toSingleString('')).toBeUndefined();
    expect(toSingleString('   ')).toBeUndefined();
    expect(toSingleString('\t\n')).toBeUndefined();
  });

  it('returns undefined for non-string scalar types', () => {
    expect(toSingleString(undefined)).toBeUndefined();
    expect(toSingleString(null)).toBeUndefined();
    expect(toSingleString(123)).toBeUndefined();
    expect(toSingleString(true)).toBeUndefined();
    expect(toSingleString({})).toBeUndefined();
  });

  it('scans arrays in order and selects the first trimmed non-empty string', () => {
    expect(toSingleString(['', 'Toyota'])).toBe('Toyota');
    expect(toSingleString(['   ', '  Mazda  ', 'Honda'])).toBe('Mazda');
    expect(toSingleString(['Lexus', 'Audi'])).toBe('Lexus');
  });

  it('skips non-string elements in arrays', () => {
    expect(toSingleString([1, 'x'])).toBe('x');
    expect(toSingleString([null, undefined, 42, 'valid'])).toBe('valid');
  });

  it('returns undefined for empty, whitespace-only, or non-string arrays', () => {
    expect(toSingleString([])).toBeUndefined();
    expect(toSingleString(['', '   '])).toBeUndefined();
    expect(toSingleString([1, 2, 3])).toBeUndefined();
    expect(toSingleString([null, undefined])).toBeUndefined();
  });

  it('returns undefined for nested arrays without throwing', () => {
    expect(toSingleString([['nested']])).toBeUndefined();
  });
});

describe('decodeSearchParam', () => {
  it('returns empty string when search param is absent or undefined', () => {
    expect(decodeSearchParam(undefined)).toBe('');
    expect(decodeSearchParam('')).toBe('');
    expect(decodeSearchParam('   ')).toBe('');
  });

  it('returns trimmed search query when plain text is provided', () => {
    expect(decodeSearchParam('كامري')).toBe('كامري');
    expect(decodeSearchParam('  تويوتا لاندكروزر  ')).toBe('تويوتا لاندكروزر');
  });

  it('decodes URL-encoded Arabic characters correctly', () => {
    expect(decodeSearchParam('%D8%AA%D9%88%D9%8A%D9%88%D8%AA%D8%A7')).toBe('تويوتا');
    expect(decodeSearchParam('%D9%86%D9%8A%D8%B3%D8%A7%D9%86%20%D8%A8%D8%A7%D8%AA%D8%B1%D9%88%D9%84')).toBe('نيسان باترول');
  });
});
