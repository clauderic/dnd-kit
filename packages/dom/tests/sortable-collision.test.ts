import {describe, expect, it} from 'bun:test';

import {DragDropManager} from '@dnd-kit/abstract';
import {Rectangle} from '@dnd-kit/geometry';
import {Sortable} from '@dnd-kit/dom/sortable';

type Box = [left: number, top: number, width: number, height: number];

function createSortables(boxes: Record<string, Box>, group?: string) {
  const manager = new DragDropManager<any, any>();

  return Object.entries(boxes).map(([id, box], index) => {
    const sortable = new Sortable(
      {id, index, group, plugins: [], transition: null, register: false},
      manager as any
    );

    manager.registry.register(sortable.droppable);
    sortable.droppable.shape = new Rectangle(...box);

    return sortable;
  });
}

function targetOf(source: Sortable, target: Sortable, x: number, y: number) {
  const {width, height} = source.droppable.shape!.boundingRectangle;
  const shape = new Rectangle(x - width / 2, y - height / 2, width, height);
  const dragOperation = {
    source: source.draggable,
    position: {current: {x, y}},
    transform: {x: 0, y: 0},
    shape: {initial: shape, current: shape},
  };

  return target.droppable.collisionDetector({
    dragOperation,
    droppable: target.droppable,
  } as any)?.id;
}

describe('sortable collision detection', () => {
  it('stays in place until the source can hold its place past a taller sibling', () => {
    const [source, taller] = createSortables({
      source: [0, 0, 100, 60],
      taller: [0, 72, 100, 200],
    });

    expect(targetOf(source, taller, 50, 70)).toBe('source');
    expect(targetOf(source, taller, 50, 150)).toBe('source');
    expect(targetOf(source, taller, 50, 230)).toBe('taller');
  });

  it('applies the same rule towards the start and along the x axis', () => {
    const [taller, below] = createSortables({
      taller: [0, 0, 100, 200],
      below: [0, 212, 100, 60],
    });
    const [source, wider] = createSortables({
      source: [0, 0, 60, 100],
      wider: [72, 0, 200, 100],
    });

    expect(targetOf(below, taller, 50, 150)).toBe('below');
    expect(targetOf(below, taller, 50, 40)).toBe('taller');
    expect(targetOf(source, wider, 150, 50)).toBe('source');
    expect(targetOf(source, wider, 230, 50)).toBe('wider');
  });

  it('collides anywhere over a sibling of equal or smaller size', () => {
    const [smaller, equal, taller] = createSortables({
      smaller: [0, 0, 100, 50],
      equal: [0, 50, 100, 50],
      taller: [0, 100, 100, 150],
    });

    expect(targetOf(equal, smaller, 50, 45)).toBe('smaller');
    expect(targetOf(taller, smaller, 50, 45)).toBe('smaller');
  });

  it('ignores sizes across the direction of the list', () => {
    const [source, wider] = createSortables({
      source: [0, 0, 100, 60],
      wider: [0, 60, 300, 60],
    });

    expect(targetOf(source, wider, 50, 70)).toBe('wider');
  });

  it('stays in place beside its next position until the sibling no longer collides', () => {
    const [source, wider] = createSortables({
      source: [0, 0, 100, 60],
      wider: [0, 60, 300, 60],
    });

    expect(targetOf(source, wider, 250, 70)).toBe('source');
    expect(targetOf(source, wider, 250, 100)).toBe('wider');
  });

  it('moves next to a distant taller sibling', () => {
    const [source, , taller] = createSortables({
      source: [0, 0, 100, 60],
      between: [0, 60, 100, 60],
      taller: [0, 120, 100, 200],
    });

    expect(targetOf(source, taller, 50, 150)).toBe('between');
  });

  it('keeps default detection across groups', () => {
    const [taller] = createSortables({taller: [0, 0, 100, 150]}, 'a');
    const [source] = createSortables({source: [0, 150, 100, 50]}, 'b');

    expect(targetOf(source, taller, 50, 120)).toBe('taller');
  });
});
