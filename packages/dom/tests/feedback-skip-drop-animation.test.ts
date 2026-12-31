import {afterEach, beforeEach, describe, expect, it, mock} from 'bun:test';

import {DragDropManager, Draggable, Feedback} from '../src/core/index.ts';

async function flush() {
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

const globals = new Map<string, PropertyDescriptor | undefined>();

function stubGlobal(name: string, value: unknown) {
  if (!globals.has(name)) {
    globals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  });
}

function createFakeElement() {
  const attributes = new Map<string, string>();
  const styleProperties = new Map<string, string>();

  const computedStyle = {
    transition: '',
    translate: 'none',
    transform: 'none',
    scale: 'none',
    rotate: 'none',
    boxSizing: 'border-box',
    paddingBlockStart: '0px',
    paddingBlockEnd: '0px',
    paddingInlineStart: '0px',
    paddingInlineEnd: '0px',
    borderInlineStartWidth: '0px',
    borderInlineEndWidth: '0px',
    borderBlockStartWidth: '0px',
    borderBlockEndWidth: '0px',
    marginTop: '0px',
    marginRight: '0px',
    marginBottom: '0px',
    marginLeft: '0px',
  };

  const view = {
    frameElement: null,
    scrollX: 0,
    scrollY: 0,
    innerWidth: 1024,
    innerHeight: 768,
    getComputedStyle: () => computedStyle,
    matchMedia: () => ({matches: false}),
    addEventListener() {},
    removeEventListener() {},
    Element: Object,
    HTMLElement: Object,
    Document: Object,
    ShadowRoot: class {},
  };

  const doc = {
    nodeType: 9,
    defaultView: view,
    documentElement: {
      getBoundingClientRect: () => ({
        top: 0,
        left: 0,
        right: 1024,
        bottom: 768,
        width: 1024,
        height: 768,
      }),
    },
    body: {
      appendChild() {},
      removeChild() {},
    },
    head: {
      prepend() {},
    },
    createElement: () => ({
      style: {},
      setAttribute() {},
      remove() {},
      getBoundingClientRect: () => ({
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
      }),
    }),
    getAnimations: () => [],
    addEventListener() {},
    removeEventListener() {},
  };

  const element = {
    nodeType: 1,
    tagName: 'DIV',
    isConnected: true,
    ownerDocument: doc,
    parentElement: doc.body,
    getRootNode: () => doc,
    getBoundingClientRect: () => ({
      top: 10,
      left: 10,
      right: 110,
      bottom: 60,
      width: 100,
      height: 50,
    }),
    style: {
      getPropertyValue: (key: string) => styleProperties.get(key) ?? '',
      setProperty: (key: string, value: string) => {
        styleProperties.set(key, value);
      },
      removeProperty: (key: string) => {
        styleProperties.delete(key);
        return '';
      },
    },
    getAttribute: (name: string) => attributes.get(name) ?? null,
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string, value: string) => {
      attributes.set(name, value);
    },
    removeAttribute: (name: string) => {
      attributes.delete(name);
    },
    getAnimations: () => [],
    addEventListener() {},
    removeEventListener() {},
  };

  return {element: element as unknown as Element, attributes, doc, view};
}

const managers: DragDropManager[] = [];

beforeEach(() => {
  stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
  stubGlobal(
    'MutationObserver',
    class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
  );
  stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
});

afterEach(async () => {
  for (const manager of managers.splice(0)) {
    manager.destroy();
  }
  await flush();
  for (const [name, descriptor] of globals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
  globals.clear();
});

describe('Feedback skipDropAnimation', () => {
  it('skips drop animation and cleans up for one drop, then animates the next drop', async () => {
    const {element, attributes, doc, view} = createFakeElement();
    stubGlobal('Document', Object);
    stubGlobal('Element', Object);
    stubGlobal('HTMLElement', Object);
    stubGlobal('window', view);
    stubGlobal('document', doc);

    const dropAnimation = mock(() => {});
    const manager = new DragDropManager({
      plugins: [Feedback.configure({feedback: 'move', dropAnimation})],
      sensors: [],
    });
    managers.push(manager);

    const draggable = new Draggable(
      {id: 'card', element, register: false},
      manager
    );
    draggable.register();
    let skip = true;
    manager.monitor.addEventListener('dragend', (event) => {
      if (skip) event.skipDropAnimation();
    });

    manager.actions.start({source: draggable, coordinates: {x: 20, y: 20}});
    await flush();
    manager.actions.move({to: {x: 80, y: 60}});
    await flush();
    expect(attributes.get('data-dnd-dragging')).toBe('true');

    manager.actions.stop();
    await flush();

    expect(dropAnimation).not.toHaveBeenCalled();
    expect(attributes.has('data-dnd-dragging')).toBe(false);
    expect(draggable.status).toBe('idle');
    expect(manager.dragOperation.status.idle).toBe(true);

    skip = false;
    manager.actions.start({source: draggable, coordinates: {x: 20, y: 20}});
    await flush();
    manager.actions.move({to: {x: 80, y: 60}});
    await flush();
    manager.actions.stop();
    await flush();

    expect(dropAnimation).toHaveBeenCalledTimes(1);
    expect(attributes.has('data-dnd-dragging')).toBe(false);
    expect(draggable.status).toBe('idle');
  });
});
