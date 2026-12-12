import {batch, signal, type Signal} from '@preact/signals-core';

export type WithHistory<T> = {
  current: T;
  initial: T;
  previous: T | undefined;
};

export class ValueHistory<T> implements WithHistory<T> {
  constructor(
    protected readonly defaultValue: T,
    protected readonly equals: (a: T, b: T) => boolean = Object.is
  ) {
    // snapshot() enumerates prototype getters, including overrides such as
    // Position.current. Update the descriptor only once per prototype.
    const prototype = Object.getPrototypeOf(this);
    for (const key of ['current', 'initial', 'previous']) {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, key);
      if (descriptor && !descriptor.enumerable) {
        Object.defineProperty(prototype, key, {enumerable: true});
      }
    }
    this.#initial = signal(defaultValue);
    this.#current = signal(defaultValue);
    this.reset = this.reset.bind(this);
    this.reset();
  }

  #initial: Signal<T>;
  #previous = signal<T>();
  #current: Signal<T>;

  /** Current value */
  public get current(): T {
    return this.#current.value;
  }

  /** Initial value */
  public get initial(): T {
    return this.#initial.value;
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
