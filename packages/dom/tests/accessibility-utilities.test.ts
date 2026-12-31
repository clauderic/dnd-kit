import {afterEach, beforeEach, describe, expect, it} from 'bun:test';

import {Accessibility, DragDropManager, Draggable} from '../src/core/index.ts';
import {
  hasInteractiveDescendant,
  implicitRole,
  supportsPressedState,
} from '../src/core/plugins/accessibility/utilities.ts';

function matchesHtml(html: string, selector: string) {
  let matched = false;
  new HTMLRewriter()
    .on(selector, {
      element() {
        matched = true;
      },
    })
    .transform(html);
  return matched;
}

function createElement(
  role: string | null,
  tagName = 'DIV',
  attributes: Record<string, string> = {},
  childrenHtml = ''
) {
  const values: Record<string, string> =
    role === null ? {...attributes} : {...attributes, role};
  let queryCalls = 0;

  return {
    tagName,
    getAttribute: (name: string) => values[name] ?? null,
    hasAttribute: (name: string) => name in values,
    setAttribute: (name: string, value: string) => {
      values[name] = value;
    },
    querySelector: (selector: string) => {
      queryCalls += 1;
      return childrenHtml && matchesHtml(childrenHtml, selector)
        ? ({} as Element)
        : null;
    },
    get queryCalls() {
      return queryCalls;
    },
  } as unknown as Element & {readonly queryCalls: number};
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
});

describe('hasInteractiveDescendant', () => {
  it('detects native controls, focusable elements, and interactive ARIA roles', () => {
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<button>x</button>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<button disabled>x</button>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<a href="/">x</a>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<details>x</details>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div contenteditable>x</div>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div tabindex="0">x</div>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div role="button">x</div>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<span role="BUTTON">x</span>')
      )
    ).toBe(true);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<span role="switch button">x</span>')
      )
    ).toBe(true);
  });

  it('ignores non-interactive descendants', () => {
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<span>plain</span>')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<input type="hidden" value="1" />')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<input type="HIDDEN" value="1" />')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(createElement(null, 'DIV', {}, '<a>no href</a>'))
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div contenteditable="FALSE">x</div>')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div tabindex="-1">x</div>')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div role="presentation">x</div>')
      )
    ).toBe(false);
    expect(
      hasInteractiveDescendant(
        createElement(null, 'DIV', {}, '<div role="button-like">x</div>')
      )
    ).toBe(false);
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

    const plain = createElement(null, 'DIV', {}, '<span>Title</span>');
    const nestedNative = createElement(
      null,
      'DIV',
      {},
      '<button>Edit</button>'
    );
    const nestedAriaButton = createElement(
      null,
      'DIV',
      {},
      '<div role="button" tabindex="0">Delete</div>'
    );
    const explicit = createElement(
      'button',
      'DIV',
      {},
      '<button>Edit</button>'
    );
    const link = createElement(null, 'A', {href: '/item'}, '<span>Link</span>');
    const cardWithHandle = createElement(
      null,
      'DIV',
      {},
      '<button>Delete</button>'
    );
    const handle = createElement(null, 'DIV', {}, '<span>Drag</span>');

    new Draggable(
      {id: 'plain', element: plain, register: false},
      manager
    ).register();
    const nestedDraggable = new Draggable(
      {id: 'nested-native', element: nestedNative, register: false},
      manager
    );
    nestedDraggable.register();
    new Draggable(
      {id: 'nested-aria', element: nestedAriaButton, register: false},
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
    new Draggable(
      {id: 'with-handle', element: cardWithHandle, handle, register: false},
      manager
    ).register();

    expect(plain.getAttribute('role')).toBe('button');
    expect(plain.getAttribute('aria-pressed')).toBe('false');
    expect(plain.getAttribute('aria-grabbed')).toBe('false');

    expect(nestedNative.getAttribute('role')).toBe('group');
    expect(nestedNative.getAttribute('aria-pressed')).toBeNull();
    expect(nestedNative.getAttribute('aria-grabbed')).toBe('false');

    expect(nestedAriaButton.getAttribute('role')).toBe('group');
    expect(nestedAriaButton.getAttribute('aria-pressed')).toBeNull();
    expect(nestedAriaButton.getAttribute('aria-grabbed')).toBe('false');

    expect(explicit.getAttribute('role')).toBe('button');
    expect(explicit.getAttribute('aria-pressed')).toBe('false');

    expect(link.getAttribute('role')).toBeNull();
    expect(link.getAttribute('aria-pressed')).toBeNull();

    // Separate non-interactive handle still gets role="button" even if outer element has buttons.
    expect(handle.getAttribute('role')).toBe('button');
    expect(handle.getAttribute('aria-pressed')).toBe('false');

    // Subsequent effect runs keep role="group" without re-querying descendants.
    const callsBefore = nestedNative.queryCalls;
    nestedDraggable.disabled = true;
    expect(nestedNative.getAttribute('aria-disabled')).toBe('true');
    expect(nestedNative.getAttribute('aria-pressed')).toBeNull();
    expect(nestedNative.queryCalls).toBe(callsBefore);
  });
});
