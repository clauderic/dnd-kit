import {describe, expect, it} from 'bun:test';
import {deepEqual} from '../src/comparators';

describe('deepEqual', () => {
  it('should return true for same primitives', () => {
    expect(deepEqual(1, 1)).toBe(true);
    expect(deepEqual('a', 'a')).toBe(true);
    expect(deepEqual(true, true)).toBe(true);
    expect(deepEqual(null, null)).toBe(true);
    expect(deepEqual(undefined, undefined)).toBe(true);
  });

  it('should return false for different primitives', () => {
    expect(deepEqual(1, 2)).toBe(false);
    expect(deepEqual('a', 'b')).toBe(false);
  });

  it('should compare functions by reference', () => {
    const fn1 = () => {};
    const fn2 = () => {};
    expect(deepEqual(fn1, fn1)).toBe(true);
    expect(deepEqual(fn1, fn2)).toBe(false);
  });

  it('should compare arrays deeply', () => {
    expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(deepEqual([1, [2, 3]], [1, [2, 3]])).toBe(true);
    expect(deepEqual([1, 2], [2, 1])).toBe(false);
  });

  it('should compare sets', () => {
    expect(deepEqual(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(deepEqual(new Set([1, 2]), new Set([1, 2, 3]))).toBe(false);
  });

  it('should compare plain objects', () => {
    expect(deepEqual({a: 1}, {a: 1})).toBe(true);
    expect(deepEqual({a: 1, b: 2}, {b: 2, a: 1})).toBe(true);
    expect(deepEqual({a: 1}, {a: 2})).toBe(false);
  });

  it('should detect differing values when only some keys match', () => {
    expect(deepEqual({a: 1, b: 1}, {a: 1, b: 2})).toBe(false);
  });

  it('should compare dates by value', () => {
    expect(deepEqual(new Date(0), new Date(0))).toBe(true);
    expect(deepEqual(new Date(0), new Date(1000))).toBe(false);
    expect(deepEqual(new Date(0) as any, {} as any)).toBe(false);
  });

  it('should compare regular expressions by source and flags', () => {
    expect(deepEqual(/a/g, /a/g)).toBe(true);
    expect(deepEqual(/a/g, /a/i)).toBe(false);
    expect(deepEqual(/a/g, /b/g)).toBe(false);
  });

  it('should compare maps by entries', () => {
    expect(deepEqual(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
    expect(deepEqual(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false);
    expect(deepEqual(new Map([['a', 1]]), new Map())).toBe(false);
    expect(
      deepEqual(new Map([['a', {nested: 1}]]), new Map([['a', {nested: 1}]]))
    ).toBe(true);
  });

  it('should return false for mismatched object types', () => {
    expect(deepEqual(new Set([1]) as any, {} as any)).toBe(false);
    expect(deepEqual(new Date(0) as any, new Map() as any)).toBe(false);
    expect(deepEqual(new Map([['a', 1]]) as any, {} as any)).toBe(false);
    expect(deepEqual({0: 1} as any, [1] as any)).toBe(false);
  });
});
