import { composeLtVersion, normalizeLtBuildNumber } from './build-version';

describe('normalizeLtBuildNumber()', () => {
  it('keeps a build number of digits, from a string or a number', () => {
    expect(normalizeLtBuildNumber('1875')).toBe('1875');
    expect(normalizeLtBuildNumber(' 42 ')).toBe('42');
    expect(normalizeLtBuildNumber(1875)).toBe('1875');
    expect(normalizeLtBuildNumber(0)).toBe('0');
  });

  it('returns "" for anything that is not a plain number', () => {
    for (const value of ['', '   ', 'abc', '12a', '1.5', '-3', '1e3', 1.5, -3, Number.NaN, Infinity, null, undefined, true, {}, ['7']]) {
      expect(normalizeLtBuildNumber(value), String(value)).toBe('');
    }
  });
});

describe('composeLtVersion()', () => {
  it('puts the build number in the patch position: <Major>.<Minor>.<Build>', () => {
    expect(composeLtVersion('1.32.0', '1875')).toBe('1.32.1875');
    expect(composeLtVersion('22.2.0', 7)).toBe('22.2.7');
    expect(composeLtVersion(' 4.0.1 ', ' 1875 ')).toBe('4.0.1875');
    expect(composeLtVersion('2.1.0-beta.3', '12')).toBe('2.1.12');
  });

  it('keeps the version unchanged without a usable build number', () => {
    expect(composeLtVersion('22.2.0', '')).toBe('22.2.0');
    expect(composeLtVersion('22.2.0', undefined)).toBe('22.2.0');
    expect(composeLtVersion('22.2.0', 'abc')).toBe('22.2.0');
  });

  it('keeps a version that is not <major>.<minor>…', () => {
    expect(composeLtVersion('unknown', '1875')).toBe('unknown');
    expect(composeLtVersion('v1.2.3', '1875')).toBe('v1.2.3');
  });

  it('starts from 0.0.0 without a version', () => {
    expect(composeLtVersion(undefined, undefined)).toBe('0.0.0');
    expect(composeLtVersion('  ', '5')).toBe('0.0.5');
    expect(composeLtVersion(3, '5')).toBe('0.0.5');
  });
});
