import { ltSerializeFormState as serialize } from './serialize-form-state';

describe('ltSerializeFormState', () => {
  it.each<[string, unknown, unknown]>([
    ['nothing entered, in three spellings', { a: '', b: null }, {}],
    ['another key order', { a: 1, b: 2 }, { b: 2, a: 1 }],
    ['equal dates', { a: new Date(5) }, { a: new Date(5) }],
  ])('same: %s', (_name, a, b) => {
    expect(serialize(a)).toBe(serialize(b));
  });

  it.each<[string, unknown, unknown]>([
    ['false and nothing', { a: false }, {}],
    ['0 and nothing', { a: 0 }, {}],
    ['a number and its text', { a: 1 }, { a: '1' }],
    ['dates', { a: new Date(5) }, { a: new Date(6) }],
    ['an empty entry in a list', { a: ['x', ''] }, { a: ['x'] }],
    ['the order of a list', { a: [1, 2] }, { a: [2, 1] }],
    ['files', { a: new File(['x'], 'a.txt') }, { a: new File(['xy'], 'a.txt') }],
    ['a set', { a: new Set([1]) }, { a: new Set([2]) }],
  ])('different: %s', (_name, a, b) => {
    expect(serialize(a)).not.toBe(serialize(b));
  });

  it('survives a cycle, and an object used twice is none', () => {
    const cycle: Record<string, unknown> = { a: 1 };
    cycle['self'] = cycle;
    expect(serialize(cycle)).toContain('circular');
    const shared = { x: 1 };
    expect(serialize({ a: shared, b: shared })).toBe(serialize({ a: { x: 1 }, b: { x: 1 } }));
  });
});
