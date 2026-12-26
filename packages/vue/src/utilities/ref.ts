import {toValue, type MaybeRefOrGetter} from 'vue';
import type {MaybeRefsOrGetters} from '../types.ts';

/**
 * Like `toValue`, but a function that declares parameters is an option value
 * (collision detector, `accept` predicate, plugins customizer), not a getter.
 */
export function toOptionValue<T>(value: MaybeRefOrGetter<T>): T {
  return typeof value === 'function' && value.length > 0
    ? (value as T)
    : toValue(value);
}

export function toValueDeep<T>(input: MaybeRefsOrGetters<T>): T {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, toOptionValue(value)])
  ) as T;
}
