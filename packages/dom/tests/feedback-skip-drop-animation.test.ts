import {afterEach, beforeEach, describe, expect, it, mock} from 'bun:test';

import {DragDropManager, Draggable, Feedback} from '../src/core/index.ts';

class FakeKeyboardEvent {
  constructor(public target?: unknown) {}
}

async function flush() {
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

const globals = new Map<string, PropertyDescriptor | undefined>();
const managers: DragDropManager[] = [];
let pendingFrames: FrameRequestCallback[] = [];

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

function flushAnimationFrames() {
  const frames = pendingFrames;
  pendingFrames = [];
  for (const cb of frames) cb(0);
}

function createFakeElement() {
  const attributes = new Map<string, string>();
  const styleProperties = new Map<string, string>();
  const focus = mock(() => {});

  const computedStyle = {
    transition: '',
    translate: 'none',
    transform: 'none',
    scale: 'none',
    rotate: 'none',
    boxSizing: 'border-box',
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
    KeyboardEvent: FakeKeyboardEvent,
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
    focus,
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

  return {element: element as unknown as Element, attributes, doc, view, focus};
}

function setup() {
  const fake = createFakeElement();
  stubGlobal('Document', Object);
  stubGlobal('Element', Object);
  stubGlobal('HTMLElement', Object);
  stubGlobal('KeyboardEvent', FakeKeyboardEvent);
  stubGlobal('window', fake.view);
  stubGlobal('document', fake.doc);

  const dropAnimation = mock(() => {});
  const manager = new DragDropManager({
    plugins: [Feedback.configure({feedback: 'move', dropAnimation})],
    sensors: [],
  });
  managers.push(manager);

  const draggable = new Draggable(
    {id: 'card', element: fake.element, register: false},
    manager
  );
  draggable.register();

  return {...fake, dropAnimation, manager, draggable};
}

async function dragAndDrop(
  manager: DragDropManager,
  draggable: Draggable,
  event?: Event
) {
  manager.actions.start({
    source: draggable,
    coordinates: {x: 20, y: 20},
    event,
  });
  await flush();
  manager.actions.move({to: {x: 80, y: 60}});
  await flush();
  manager.actions.stop({event});
  await flush();
}

beforeEach(() => {
  pendingFrames = [];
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
    pendingFrames.push(cb);
    return pendingFrames.length;
  });
});

afterEach(async () => {
  for (const manager of managers.splice(0)) {
    manager.destroy();
  }
  await flush();
  pendingFrames = [];
  for (const [name, descriptor] of globals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
  globals.clear();
});

describe('Feedback skipDropAnimation', () => {
  it('skips drop animation and cleans up for one drop, then animates the next drop', async () => {
    const {attributes, dropAnimation, manager, draggable} = setup();
    let skip = true;
    manager.monitor.addEventListener('dragend', (event) => {
      if (skip) event.skipDropAnimation();
    });

    await dragAndDrop(manager, draggable);

    expect(dropAnimation).not.toHaveBeenCalled();
    expect(attributes.has('data-dnd-dragging')).toBe(false);
    expect(draggable.status).toBe('idle');
    expect(manager.dragOperation.status.idle).toBe(true);

    skip = false;
    await dragAndDrop(manager, draggable);

    expect(dropAnimation).toHaveBeenCalledTimes(1);
    expect(attributes.has('data-dnd-dragging')).toBe(false);
    expect(draggable.status).toBe('idle');
  });

  it('restores keyboard focus after skipDropAnimation() once the drag returns to idle', async () => {
    const {element, dropAnimation, manager, draggable, focus} = setup();
    manager.monitor.addEventListener('dragend', (event) => {
      event.skipDropAnimation();
    });

    const keyEvent = new FakeKeyboardEvent(element) as unknown as KeyboardEvent;
    await dragAndDrop(manager, draggable, keyEvent);

    expect(dropAnimation).not.toHaveBeenCalled();
    expect(manager.dragOperation.status.idle).toBe(true);
    expect(focus).not.toHaveBeenCalled();

    flushAnimationFrames();

    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('does not call focus when a keyboard-dragged element is removed during dragend', async () => {
    const {element, manager, draggable, focus} = setup();
    manager.monitor.addEventListener('dragend', (event) => {
      event.skipDropAnimation();
      draggable.unregister();
    });

    const keyEvent = new FakeKeyboardEvent(element) as unknown as KeyboardEvent;
    await dragAndDrop(manager, draggable, keyEvent);
    flushAnimationFrames();

    expect(focus).not.toHaveBeenCalled();
  });

  it('waits for overlay finalize before restoring keyboard focus', async () => {
    const {element, manager, draggable, focus} = setup();
    const overlay = createFakeElement().element;
    const feedback = manager.registry.plugins.get(Feedback as any) as Feedback;
    feedback.overlay = overlay;

    manager.monitor.addEventListener('dragend', (event) => {
      event.skipDropAnimation();
    });

    const keyEvent = new FakeKeyboardEvent(element) as unknown as KeyboardEvent;
    await dragAndDrop(manager, draggable, keyEvent);

    // An rAF firing before setTimeout(finalize, 0) must not consume focus restore.
    flushAnimationFrames();
    expect(focus).not.toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 10));
    await flush();
    expect(draggable.status).toBe('idle');

    flushAnimationFrames();
    expect(focus).toHaveBeenCalledTimes(1);
  });
});
