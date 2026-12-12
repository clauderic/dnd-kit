import {batch, signal} from '@preact/signals-core';

export type WithHistory<T> = {
  current: T;
  initial: T;
  previous: T | undefined;
};

const initialized = new WeakSet<object>();

export class ValueHistory<T> implements WithHistory<T> {
  constructor(
    protected readonly defaultValue: T,
    protected readonly equals: (a: T, b: T) => boolean = Object.is
  ) {
    // snapshot() enumerates inherited getters. A subclass may override some
    // of the accessors, so initialize each prototype up to ValueHistory once.
    let prototype = Object.getPrototypeOf(this);
    while (prototype && !initialized.has(prototype)) {
      for (const key of ['current', 'initial', 'previous']) {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, key);
        if (descriptor?.configurable && !descriptor.enumerable) {
          Object.defineProperty(prototype, key, {enumerable: true});
        }
      }
      initialized.add(prototype);
      if (prototype === ValueHistory.prototype) break;
      prototype = Object.getPrototypeOf(prototype);
    }

    this.reset = this.reset.bind(this);
    this.reset();
  }

  // An overridden reset() can set current directly. Start empty so that
  // first assignment establishes the initial value without a previous entry.
  #initial = signal<T>();
  #previous = signal<T>();
  #current = signal<T>();

  /** Current value */
  public get current(): T {
    return this.#current.value!;
  }

  /** Initial value */
  public get initial(): T {
    return this.#initial.value!;
  }

  /** Previous value */
  public get previous(): T | undefined {
    return this.#previous.value;
  }

  /** Set the current value */
  public set current(value: T) {
    const current = this.#current.peek();

    if (value && current && this.equals(current, value)) {
      return;
    }

    batch(() => {
      if (!this.#initial.value) {
        this.#initial.value = value;
      }

      this.#previous.value = current;
      this.#current.value = value;
    });
  }

  /** Reset the state to the initial value */
  public reset(value = this.defaultValue) {
    batch(() => {
      this.#previous.value = undefined;
      this.#initial.value = value;
      this.#current.value = value;
    });
  }
}
