import {expect, it} from 'bun:test';
import {effect, snapshot, ValueHistory} from '@dnd-kit/state';

it('snapshots history fields inherited through an intermediate override', () => {
  class Intermediate extends ValueHistory<number> {
    get current() {
      return super.current;
    }

    set current(value: number) {
      super.current = value;
    }
  }
  class Child extends Intermediate {}

  const history = new Child(1);
  history.current = 2;
  expect(snapshot(history)).toMatchObject({
    initial: 1,
    previous: 1,
    current: 2,
  });
});

it('publishes history atomically and retains enumerable snapshots', () => {
  const history = new ValueHistory({n: 1}, (a, b) => a.n === b.n);
  const seen: unknown[] = [];
  const dispose = effect(() => {
    seen.push([history.initial.n, history.previous?.n, history.current.n]);
  });
  try {
    history.current = {n: 2};
    const copy = snapshot(history);
    history.current = {n: 2};
    history.current = {n: 3};
    const {reset} = history;
    reset();
    expect(seen).toEqual([
      [1, undefined, 1],
      [1, 1, 2],
      [1, 2, 3],
      [1, undefined, 1],
    ]);
    expect(copy.initial.n).toBe(1);
    expect(copy.previous?.n).toBe(1);
    expect(copy.current.n).toBe(2);
  } finally {
    dispose();
  }
});
