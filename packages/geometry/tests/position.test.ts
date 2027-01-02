import {expect, it} from 'bun:test';
import {effect, snapshot} from '@dnd-kit/state';
import {Position} from '../src/index';

it('includes inherited fields when a position is constructed first', () => {
  const position = new Position({x: 1, y: 2});
  position.current = {x: 3, y: 4};
  expect(snapshot(position)).toMatchObject({
    initial: {x: 1, y: 2},
    previous: {x: 1, y: 2},
    current: {x: 3, y: 4},
  });
});

it('allows overridden reset to read cached values during construction', () => {
  const resets: [Position['delta'], Position['direction']][] = [];
  class CustomPosition extends Position {
    reset(coordinates = this.defaultValue) {
      super.reset(coordinates);
      resets.push([this.delta, this.direction]);
    }
  }

  const position = new CustomPosition({x: 1, y: 2});
  expect(resets).toEqual([[{x: 0, y: 0}, null]]);
  expect(position.delta).toBe(resets[0][0]);
  position.current = {x: 3, y: 2};
  expect(position.delta).toEqual({x: 2, y: 0});
  expect(position.direction).toBe('right');
});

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
