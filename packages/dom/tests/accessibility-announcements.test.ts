import {afterEach, beforeEach, describe, expect, it} from 'bun:test';

import {Accessibility} from '../src/core/plugins/accessibility/Accessibility.ts';
import type {Announcements} from '../src/core/plugins/accessibility/types.ts';

function createFakeElement(tagName = 'DIV') {
  const attributes = new Map<string, string>();
  const children: any[] = [];

  return {
    tagName,
    id: '',
    style: {setProperty() {}},
    children,
    getAttribute: (name: string) => attributes.get(name) ?? null,
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    appendChild(child: any) {
      children.push(child);
      return child;
    },
    remove() {},
    get isConnected() {
      return true;
    },
  };
}

function createManager() {
  const listeners = new Map<string, (event: any, manager: any) => void>();
  const activator = createFakeElement();
  const manager = {
    monitor: {
      addEventListener(
        name: string,
        handler: (event: any, manager: any) => void
      ) {
        listeners.set(name, handler);
        return () => listeners.delete(name);
      },
    },
    registry: {
      draggables: {
        value: [{element: activator, isDragging: false, disabled: false}],
      },
    },
  };

  return {
    manager: manager as any,
    dispatch(name: string) {
      listeners.get(name)?.({}, manager);
    },
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Accessibility announcements', () => {
  const originalDocument = (globalThis as any).document;
  let liveRegionText: {nodeValue: string};

  beforeEach(() => {
    (globalThis as any).document = {
      createElement: (tagName: string) => createFakeElement(tagName),
      createTextNode: (value: string) => (liveRegionText = {nodeValue: value}),
      body: {append() {}},
    };
  });

  afterEach(() => {
    (globalThis as any).document = originalDocument;
  });

  const announcements: Announcements = {
    dragstart: () => 'Picked up item.',
    dragover: () => 'Item is over target.',
    dragend: () => undefined,
  };

  it('cancels a pending dragover announcement on dragend without an announcement', async () => {
    const {manager, dispatch} = createManager();
    const plugin = new Accessibility(manager, {announcements, debounce: 10});

    dispatch('dragstart');
    expect(liveRegionText.nodeValue).toBe('Picked up item.');

    dispatch('dragover');
    dispatch('dragend');
    await wait(30);

    expect(liveRegionText.nodeValue).toBe('Picked up item.');

    plugin.destroy();
  });

  it('cancels a pending dragover announcement on destroy', async () => {
    const {manager, dispatch} = createManager();
    const plugin = new Accessibility(manager, {announcements, debounce: 10});

    dispatch('dragstart');
    dispatch('dragover');
    plugin.destroy();
    await wait(30);

    expect(liveRegionText.nodeValue).toBe('Picked up item.');
  });

  it('still applies a dragover announcement after the debounce', async () => {
    const {manager, dispatch} = createManager();
    const plugin = new Accessibility(manager, {announcements, debounce: 10});

    dispatch('dragstart');
    dispatch('dragover');
    await wait(30);

    expect(liveRegionText.nodeValue).toBe('Item is over target.');

    plugin.destroy();
  });
});
