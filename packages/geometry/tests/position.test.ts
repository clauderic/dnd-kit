import {expect, it} from 'bun:test';
import {effect, snapshot} from '@dnd-kit/state';
import {Position} from '../src/index';

it('caches position deltas and updates direction only when it changes', () => {
  const position = new Position({x: 1, y: 1});
  const directions: (string | null)[] = [];
  const dispose = effect(() => {
    directions.push(position.direction);
  });
  try {
    position.current = {x: 3, y: 1};
    const delta = position.delta;
    expect(position.delta).toBe(delta);
    const copy = snapshot(position);
    position.current = {x: 5, y: 1};
    expect(position.delta).toEqual({x: 4, y: 0});
    position.current = {x: 5, y: 2};
    position.reset();
    expect(directions).toEqual([null, 'right', 'down', null]);
    expect(copy.current).toEqual({x: 3, y: 1});
    expect(position.delta).toEqual({x: 0, y: 0});
  } finally {
    dispose();
  }
});
