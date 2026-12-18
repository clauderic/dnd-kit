import {describe, expect, it} from 'bun:test';

import {
  DragDropManager,
  Draggable as AbstractDraggable,
  type Data,
} from '@dnd-kit/abstract';
import {
  Draggable,
  Droppable,
  Feedback,
  Scroller,
  type DragDropManager as DOMManager,
} from '@dnd-kit/dom';
import {batch, effect, snapshot} from '@dnd-kit/state';
import {
  Sortable,
  SortableDraggable,
  SortableDroppable,
  isSortable,
  isSortableOperation,
  resolveSortablePlugins,
} from '@dnd-kit/dom/sortable';
import type {SortableDisabled} from '@dnd-kit/dom/sortable';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface CreateSortableOptions {
  id?: string | number;
  index?: number;
  group?: string;
  disabled?: boolean | SortableDisabled;
}

function createSortable({
  id = 's1',
  index = 0,
  group,
  disabled,
}: CreateSortableOptions = {}) {
  const sortable = new Sortable(
    {id, index, group, disabled, plugins: [], transition: null},
    undefined
  );
  return sortable;
}

function createDraggable(id: string | number) {
  return new Draggable({id}, undefined);
}

function createDroppable(id: string | number) {
  return new Droppable({id}, undefined);
}

function mockOperation(source: Draggable | null, target: Droppable | null) {
  const manager = new DragDropManager<Draggable, Droppable>();
  const operation = manager.dragOperation.snapshot();
  manager.destroy();
  return {...operation, source, target};
}

it('accepts DOM adapters built on the abstract draggable', () => {
  class Adapter extends AbstractDraggable<Data, DOMManager> {
    element: Element | undefined;
    handle: Element | undefined;
  }

  const source: Draggable = new Adapter({id: 'adapter'}, undefined);
  expect(isSortable(source)).toBe(false);
  source.destroy();
});

it('keeps the published DOM accessors enumerable and writable', () => {
  for (const [prototype, key] of [
    [Draggable.prototype, 'element'],
    [Draggable.prototype, 'handle'],
    [Droppable.prototype, 'proxy'],
    [Feedback.prototype, 'overlay'],
    [Scroller.prototype, 'autoScrolling'],
  ] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, key);
    expect(descriptor).toMatchObject({enumerable: true, configurable: true});
    expect(typeof descriptor?.get).toBe('function');
    expect(typeof descriptor?.set).toBe('function');
  }
});

it('keeps sortable group and index enumerable and reactive', () => {
  const sortable = createSortable({index: 1, group: 'a'});
  const seen: unknown[] = [];
  const dispose = effect(() => {
    seen.push([sortable.group, sortable.index]);
  });
  try {
    const before = snapshot(sortable);
    batch(() => {
      sortable.group = 0;
      sortable.index = 0;
    });
    sortable.index = 0;
    expect(seen).toEqual([
      ['a', 1],
      [0, 0],
    ]);
    expect(before.group).toBe('a');
    expect(before.index).toBe(1);
    expect(snapshot(sortable).group).toBe(0);
  } finally {
    dispose();
    sortable.destroy();
  }
});

// ---------------------------------------------------------------------------
// isSortable
// ---------------------------------------------------------------------------

describe('isSortable', () => {
  it('should return true for a SortableDraggable', () => {
    const sortable = createSortable({id: 's1', index: 0});
    expect(isSortable(sortable.draggable)).toBe(true);
    expect(sortable.draggable).toBeInstanceOf(SortableDraggable);
  });

  it('should return true for a SortableDroppable', () => {
    const sortable = createSortable({id: 's1', index: 0});
    expect(isSortable(sortable.droppable)).toBe(true);
    expect(sortable.droppable).toBeInstanceOf(SortableDroppable);
  });

  it('should return false for a plain Draggable', () => {
    const draggable = createDraggable('d1');
    expect(isSortable(draggable)).toBe(false);
  });

  it('should return false for a plain Droppable', () => {
    const droppable = createDroppable('d1');
    expect(isSortable(droppable)).toBe(false);
  });

  it('should return false for null', () => {
    expect(isSortable(null)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// isSortableOperation
// ---------------------------------------------------------------------------

describe('isSortableOperation', () => {
  it('should return true when source and target are both sortable', () => {
    const s1 = createSortable({id: 's1', index: 0});
    const s2 = createSortable({id: 's2', index: 1});
    const op = mockOperation(s1.draggable, s2.droppable);
    expect(isSortableOperation(op)).toBe(true);
  });

  it('should return false when source is a plain Draggable', () => {
    const draggable = createDraggable('d1');
    const sortable = createSortable({id: 's1', index: 0});
    const op = mockOperation(draggable, sortable.droppable);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should return false when target is a plain Droppable', () => {
    const sortable = createSortable({id: 's1', index: 0});
    const droppable = createDroppable('d1');
    const op = mockOperation(sortable.draggable, droppable);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should return false when source is null', () => {
    const sortable = createSortable({id: 's1', index: 0});
    const op = mockOperation(null, sortable.droppable);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should return false when target is null', () => {
    const sortable = createSortable({id: 's1', index: 0});
    const op = mockOperation(sortable.draggable, null);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should return false when both are null', () => {
    const op = mockOperation(null, null);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should return false when both are plain (non-sortable)', () => {
    const draggable = createDraggable('d1');
    const droppable = createDroppable('d2');
    const op = mockOperation(draggable, droppable);
    expect(isSortableOperation(op)).toBe(false);
  });

  it('should narrow types to expose sortable properties on source', () => {
    const s1 = createSortable({id: 's1', index: 2, group: 'groupA'});
    const s2 = createSortable({id: 's2', index: 5, group: 'groupA'});
    const op = mockOperation(s1.draggable, s2.droppable);

    if (isSortableOperation(op)) {
      expect(op.source!.index).toBe(2);
      expect(op.source!.initialIndex).toBe(2);
      expect(op.source!.group).toBe('groupA');
      expect(op.source!.initialGroup).toBe('groupA');
      expect(op.target!.index).toBe(5);
      expect(op.target!.group).toBe('groupA');
    } else {
      throw new Error('Expected isSortableOperation to return true');
    }
  });
});

// ---------------------------------------------------------------------------
// Sortable disabled
// ---------------------------------------------------------------------------

describe('Sortable disabled', () => {
  it('sets sortable.disabled when disabled is true', () => {
    const sortable = createSortable({disabled: true});
    expect(sortable.disabled).toBe(true);
  });

  it('disables dragging when disabled is true', () => {
    const sortable = createSortable({disabled: true});
    expect(sortable.draggable.disabled).toBe(true);
  });

  it('disables dropping when disabled is true', () => {
    const sortable = createSortable({disabled: true});
    expect(sortable.droppable.disabled).toBe(true);
  });

  it('clears sortable.disabled when disabled is false', () => {
    const sortable = createSortable({disabled: false});
    expect(sortable.disabled).toBe(false);
  });

  it('keeps dragging enabled when disabled is false', () => {
    const sortable = createSortable({disabled: false});
    expect(sortable.draggable.disabled).toBe(false);
  });

  it('keeps dropping enabled when disabled is false', () => {
    const sortable = createSortable({disabled: false});
    expect(sortable.droppable.disabled).toBe(false);
  });

  it('disables dragging when disabled.draggable is true', () => {
    const sortable = createSortable({disabled: {draggable: true}});

    expect(sortable.draggable.disabled).toBe(true);
  });

  it('returns split disabled state when disabled.draggable is true', () => {
    const sortable = createSortable({disabled: {draggable: true}});

    expect(sortable.disabled).toEqual({draggable: true, droppable: false});
  });

  it('keeps dropping enabled when disabled.draggable is true', () => {
    const sortable = createSortable({disabled: {draggable: true}});

    expect(sortable.droppable.disabled).toBe(false);
  });

  it('keeps dragging enabled when disabled.droppable is true', () => {
    const sortable = createSortable({disabled: {droppable: true}});

    expect(sortable.draggable.disabled).toBe(false);
  });

  it('returns split disabled state when disabled.droppable is true', () => {
    const sortable = createSortable({disabled: {droppable: true}});

    expect(sortable.disabled).toEqual({draggable: false, droppable: true});
  });

  it('disables dropping when disabled.droppable is true', () => {
    const sortable = createSortable({disabled: {droppable: true}});

    expect(sortable.droppable.disabled).toBe(true);
  });

  it('disables dragging when both disabled flags are true', () => {
    const sortable = createSortable({
      disabled: {draggable: true, droppable: true},
    });

    expect(sortable.draggable.disabled).toBe(true);
  });

  it('disables dropping when both disabled flags are true', () => {
    const sortable = createSortable({
      disabled: {draggable: true, droppable: true},
    });

    expect(sortable.droppable.disabled).toBe(true);
  });

  it('clears sortable.disabled when disabled is reset to false', () => {
    const sortable = createSortable({
      disabled: {draggable: true, droppable: true},
    });
    sortable.disabled = false;

    expect(sortable.disabled).toBe(false);
  });

  it('re-enables dragging when disabled is reset to false', () => {
    const sortable = createSortable({
      disabled: {draggable: true, droppable: true},
    });
    sortable.disabled = false;

    expect(sortable.draggable.disabled).toBe(false);
  });

  it('re-enables dropping when disabled is reset to false', () => {
    const sortable = createSortable({
      disabled: {draggable: true, droppable: true},
    });
    sortable.disabled = false;

    expect(sortable.droppable.disabled).toBe(false);
  });
});

describe('resolveSortablePlugins', () => {
  it('passes the sortable defaults to a plugin callback', () => {
    const sortable = new Sortable({id: 'item', index: 0}, undefined);
    const plugins = resolveSortablePlugins((defaults) => [...defaults]);

    expect(plugins.length).toBeGreaterThan(0);
    expect(plugins).toEqual(sortable.draggable.plugins);
  });

  it('lets an explicit empty list replace the defaults', () => {
    expect(resolveSortablePlugins([])).toEqual([]);
  });
});
