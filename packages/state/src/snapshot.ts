import {untracked} from '@preact/signals-core';

export function snapshot<T extends object>(value: T): T {
  return untracked(() => {
    const output = {} as T;

    for (const key in value) {
      // Use assignment for fresh keys. Inherited names (including __proto__)
      // must be defined as data properties without invoking prototype setters.
      const entry = value[key];
      if (!(key in output)) {
        output[key] = entry;
        continue;
      }
      Object.defineProperty(output, key, {
        value: entry,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    }

    return output;
  });
}
