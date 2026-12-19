import {describe, expect, it} from 'bun:test';

import {
  implicitRole,
  isFocusable,
  supportsPressedState,
} from '../src/core/plugins/accessibility/utilities.ts';

function createElement(
  role: string | null,
  tagName = 'DIV',
  attributes: Record<string, string> = {}
) {
  const values: Record<string, string> =
    role === null ? attributes : {...attributes, role};

  return {
    tagName,
    getAttribute: (name: string) => values[name] ?? null,
    hasAttribute: (name: string) => name in values,
  } as Element;
}

describe('isFocusable', () => {
  it('only treats anchors with an href as natively focusable', () => {
    expect(isFocusable(createElement(null, 'A'))).toBe(false);
    expect(isFocusable(createElement(null, 'A', {href: ''}))).toBe(true);
    expect(isFocusable(createElement(null, 'A', {href: '/'}))).toBe(true);
  });
});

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
