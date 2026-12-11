import {afterEach, beforeEach, describe, expect, it} from 'bun:test';

import {getWindow} from '../src/utilities/execution-context/getWindow.ts';

const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;

const originalNode = Object.getOwnPropertyDescriptor(globalThis, 'Node');

beforeEach(() => {
  Object.defineProperty(globalThis, 'Node', {
    configurable: true,
    value: {ELEMENT_NODE, DOCUMENT_NODE},
  });
});

afterEach(() => {
  if (originalNode) {
    Object.defineProperty(globalThis, 'Node', originalNode);
  } else {
    Reflect.deleteProperty(globalThis, 'Node');
  }
});

function createWindow() {
  return {} as typeof window;
}

function createDocument(defaultView: typeof window | null) {
  return {nodeType: DOCUMENT_NODE, defaultView} as Document;
}

describe('getWindow', () => {
  it('returns the window of a document', () => {
    const frameWindow = createWindow();

    expect(getWindow(createDocument(frameWindow))).toBe(frameWindow);
  });

  it('returns the window of the document that owns an element', () => {
    const frameWindow = createWindow();
    const element = {
      nodeType: ELEMENT_NODE,
      ownerDocument: createDocument(frameWindow),
    } as Element;

    expect(getWindow(element)).toBe(frameWindow);
  });

  it('ignores a `defaultView` property on an element', () => {
    const frameWindow = createWindow();
    const element = {
      nodeType: ELEMENT_NODE,
      ownerDocument: createDocument(frameWindow),
      defaultView: 'compact',
    } as unknown as Element;

    expect(getWindow(element)).toBe(frameWindow);
  });
});
