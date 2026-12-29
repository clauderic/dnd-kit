import {afterEach, beforeEach, describe, expect, it} from 'bun:test';
import {DragDropManager as AbstractDragDropManager} from '@dnd-kit/abstract';
import {Accessibility, Draggable, type DragDropManager} from '@dnd-kit/dom';

import type {Announcements} from '../src/core/plugins/accessibility/types.ts';

const DEBOUNCE = 5;
const documentDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  'document'
);

/** Every text written to the live region, in order. */
let updates: string[];

function createTextNode(value: string) {
  return {
    get nodeValue() {
      return value;
    },
    set nodeValue(next: string) {
      if (next === value) return;
      value = next;
      updates.push(next);
    },
  };
}

function createElement(tagName = 'div') {
  const attributes = new Map<string, string>();

  return {
    tagName,
    isConnected: true,
    style: {setProperty() {}},
    append() {},
    appendChild() {},
    remove() {},
    hasAttribute: (name: string) => attributes.has(name),
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
  };
}

beforeEach(() => {
  updates = [];
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {createElement, createTextNode, body: createElement('body')},
  });
});

afterEach(() => {
  if (documentDescriptor) {
    Object.defineProperty(globalThis, 'document', documentDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, 'document');
  }
});

async function setup(announcements?: Partial<Announcements>) {
  const manager = new AbstractDragDropManager() as unknown as DragDropManager;
  const draggable = new Draggable(
    {id: 1, element: createElement() as unknown as Element, effects: () => []},
    manager
  );
  const accessibility = new Accessibility(manager, {
    announcements: announcements as Announcements | undefined,
    debounce: DEBOUNCE,
  });
  const settle = () =>
    new Promise((resolve) => setTimeout(resolve, DEBOUNCE * 4));

  // The live region is created by an effect.
  await settle();

  return {
    settle,
    dispatch(name: keyof Announcements, target: number | null = null) {
      const operation = {
        source: {id: 1},
        target: target === null ? null : {id: target},
      };
      manager.monitor.dispatch(name, {operation} as any);
    },
    destroy() {
      accessibility.destroy();
      draggable.destroy();
      manager.destroy();
    },
  };
}

const movedOver = (id: number) =>
  `Draggable item 1 was moved over droppable target ${id}.`;

describe('Accessibility announcements', () => {
  it('announces moving back over the same target', async () => {
    const {dispatch, settle, destroy} = await setup();

    // Moving down past item 3 and back up targets item 3 both times. In
    // between, the source is its own target, which isn't announced.
    for (const target of [3, 1, 3, 1, 3, 1]) {
      dispatch('dragover', target);
      await settle();
    }

    expect(updates).toEqual([movedOver(3), '', movedOver(3), '', movedOver(3)]);
    destroy();
  });

  it('announces the current target after briefly leaving it', async () => {
    const {dispatch, settle, destroy} = await setup();

    dispatch('dragover', 2);
    await settle();
    dispatch('dragover');
    dispatch('dragover', 2);
    await settle();

    expect(updates).toEqual([movedOver(2), '', movedOver(2)]);
    destroy();
  });

  it('keeps the neighbour when the item becomes its own target', async () => {
    const {dispatch, settle, destroy} = await setup({
      dragover: ({operation: {source, target}}) =>
        `${source?.id} over ${target?.id}`,
    });

    // Sorting targets the neighbour and then the item itself.
    for (const neighbour of [null, 2, 3, 3]) {
      if (neighbour) dispatch('dragover', neighbour);
      dispatch('dragover', 1);
      await settle();
    }

    expect(updates).toEqual(['1 over 1', '1 over 2', '1 over 1', '1 over 3']);
    destroy();
  });

  it('announces a drop between clearing and repeating the text', async () => {
    const frames: (() => void)[] = [];
    const {dispatch, settle, destroy} = await setup();
    const requestFrame = globalThis.requestAnimationFrame;

    dispatch('dragover', 2);
    await settle();
    globalThis.requestAnimationFrame = (callback) =>
      frames.push(callback as () => void);

    try {
      dispatch('dragover', 2);
      await settle();
      frames.shift()?.();
      expect(updates.at(-1)).toBe('');

      dispatch('dragend', 2);
      for (const frame of frames.splice(0)) frame();
      expect(updates.at(-1)).toBe(
        'Draggable item 1 was dropped over droppable target 2'
      );
      await settle();
      expect(frames).toEqual([]);
    } finally {
      globalThis.requestAnimationFrame = requestFrame;
    }
    destroy();
  });

  it('does not repeat the same text on every movement', async () => {
    const {dispatch, settle, destroy} = await setup({dragmove: () => 'Moving'});

    for (let i = 0; i < 3; i++) {
      dispatch('dragmove');
      await settle();
    }

    expect(updates).toEqual(['Moving']);
    destroy();
  });
});
