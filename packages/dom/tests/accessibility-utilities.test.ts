import {afterEach, beforeEach, describe, expect, it} from 'bun:test';

import {Accessibility, DragDropManager, Draggable} from '../src/core/index.ts';
import {
  implicitRole,
  supportsPressedState,
} from '../src/core/plugins/accessibility/utilities.ts';

function createElement(
  role: string | null,
  tagName = 'DIV',
  attributes: Record<string, string> = {},
  options: {hasNestedInteractive?: boolean} = {}
) {
  const values: Record<string, string> =
    role === null ? {...attributes} : {...attributes, role};

  return {
    tagName,
    getAttribute: (name: string) => values[name] ?? null,
    hasAttribute: (name: string) => name in values,
    setAttribute: (name: string, value: string) => {
      values[name] = value;
    },
    querySelector: (selector: string) =>
      options.hasNestedInteractive &&
      selector.includes('button:not([disabled])') &&
      selector.includes('input:not([disabled]):not([type="hidden"])')
        ? ({} as Element)
        : null,
  } as unknown as Element;
}

describe('implicitRole', () => {
  it('returns the native role of buttons and links', () => {
    expect(implicitRole(createElement(null, 'BUTTON'))).toBe('button');
    expect(implicitRole(createElement(null, 'A', {href: '/'}))).toBe('link');
  });

  it('returns null for elements without a native role', () => {
    expect(implicitRole(createElement(null))).toBeNull();
    expect(implicitRole(createElement(null, 'A'))).toBeNull();
  });
});

describe('supportsPressedState', () => {
  it('allows aria-pressed on activators without a role', () => {
    expect(supportsPressedState(createElement(null))).toBe(true);
    expect(supportsPressedState(createElement(null, 'BUTTON'))).toBe(true);
  });

  it('allows aria-pressed on activators with role="button"', () => {
    expect(supportsPressedState(createElement('button'))).toBe(true);
  });

  it('skips aria-pressed on activators with another role', () => {
    expect(supportsPressedState(createElement('tab'))).toBe(false);
    expect(supportsPressedState(createElement('option'))).toBe(false);
    expect(supportsPressedState(createElement('treeitem'))).toBe(false);
  });

  it('skips aria-pressed on links without a role', () => {
    expect(supportsPressedState(createElement(null, 'A', {href: '/'}))).toBe(
      false
    );
  });

  it('respects a non-button fallback role when no role is set', () => {
    expect(supportsPressedState(createElement(null), 'group')).toBe(false);
    expect(supportsPressedState(createElement('button'), 'group')).toBe(true);
    expect(supportsPressedState(createElement(null, 'BUTTON'), 'group')).toBe(
      true
    );
  });
});

describe('Accessibility plugin activator roles', () => {
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const managers: DragDropManager[] = [];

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

  beforeEach(() => {
    stubGlobal('document', {
      body: {append() {}},
      createElement: () => ({
        id: '',
        style: {setProperty() {}},
        setAttribute() {},
        appendChild() {},
        remove() {},
        isConnected: true,
      }),
      createTextNode: () => ({nodeValue: ''}),
    });
    stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
  });

  afterEach(() => {
    for (const manager of managers.splice(0)) {
      manager.destroy();
    }
    for (const [name, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    globals.clear();
  });

  it('assigns role="group" without aria-pressed to activators with interactive descendants', () => {
    const manager = new DragDropManager({
      plugins: [Accessibility],
      sensors: [],
    });
    managers.push(manager);

    const plain = createElement(null, 'DIV');
    const nested = createElement(null, 'DIV', {}, {hasNestedInteractive: true});
    const explicit = createElement(
      'button',
      'DIV',
      {},
      {hasNestedInteractive: true}
    );
    const link = createElement(
      null,
      'A',
      {href: '/item'},
      {hasNestedInteractive: true}
    );

    new Draggable(
      {id: 'plain', element: plain, register: false},
      manager
    ).register();
    new Draggable(
      {id: 'nested', element: nested, register: false},
      manager
    ).register();
    new Draggable(
      {id: 'explicit', element: explicit, register: false},
      manager
    ).register();
    new Draggable(
      {id: 'link', element: link, register: false},
      manager
    ).register();

    expect(plain.getAttribute('role')).toBe('button');
    expect(plain.getAttribute('aria-pressed')).toBe('false');
    expect(plain.getAttribute('aria-grabbed')).toBe('false');

    expect(nested.getAttribute('role')).toBe('group');
    expect(nested.getAttribute('aria-pressed')).toBeNull();
    expect(nested.getAttribute('aria-grabbed')).toBe('false');

    expect(explicit.getAttribute('role')).toBe('button');
    expect(explicit.getAttribute('aria-pressed')).toBe('false');

    expect(link.getAttribute('role')).toBeNull();
    expect(link.getAttribute('aria-pressed')).toBeNull();
  });
});
