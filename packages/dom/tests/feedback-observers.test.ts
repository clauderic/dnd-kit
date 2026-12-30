import {expect, it, mock} from 'bun:test';

import {createDocumentMutationObserver} from '../src/core/plugins/feedback/observers.ts';

function checkReinsertedFeedback(inShadowRoot: boolean) {
  const originalObserver = Object.getOwnPropertyDescriptor(
    globalThis,
    'MutationObserver'
  );
  let notify!: (records: MutationRecord[]) => void;
  const observe = mock(() => {});
  Object.defineProperty(globalThis, 'MutationObserver', {
    configurable: true,
    value: class {
      constructor(callback: typeof notify) {
        notify = callback;
      }
      observe = observe;
    },
  });

  let open = true;
  const showPopover = mock(() => {
    open = true;
  });
  const ownerDocument = {body: {}};
  const root = inShadowRoot ? {host: {}} : ownerDocument;
  const element = {
    ownerDocument,
    getRootNode: () => root,
    isConnected: true,
    parentNode: {},
    nextElementSibling: null,
    contains: (node: unknown) => node === element,
    hasAttribute: (name: string) => name === 'popover',
    matches: (selector: string) => selector === ':popover-open' && open,
    showPopover,
    hidePopover() {},
  } as unknown as Element;

  try {
    createDocumentMutationObserver(element, null, element);
    expect(observe).toHaveBeenCalledWith(
      inShadowRoot ? root : ownerDocument.body,
      {
        childList: true,
        subtree: true,
      }
    );

    open = false;
    notify([
      {addedNodes: [{contains: () => false}]},
    ] as unknown as MutationRecord[]);
    expect(showPopover).not.toHaveBeenCalled();

    notify([{addedNodes: [element]}] as unknown as MutationRecord[]);
    expect(showPopover).toHaveBeenCalledTimes(1);
    expect(open).toBe(true);

    if (inShadowRoot) {
      const insertAdjacentElement = mock(() => {});
      const placeholder = {
        parentNode: {},
        previousElementSibling: null,
        contains: (node: unknown) => node === placeholder,
        insertAdjacentElement,
      } as unknown as Element;
      createDocumentMutationObserver(element, placeholder, element);

      notify([{addedNodes: [placeholder]}] as unknown as MutationRecord[]);
      expect(insertAdjacentElement).not.toHaveBeenCalled();
    }
  } finally {
    if (originalObserver) {
      Object.defineProperty(globalThis, 'MutationObserver', originalObserver);
    } else {
      Reflect.deleteProperty(globalThis, 'MutationObserver');
    }
  }
}

it('reopens reinserted drag feedback in the document', () => {
  checkReinsertedFeedback(false);
});

it('reopens reinserted feedback in a shadow root without moving the real item between parents', () => {
  checkReinsertedFeedback(true);
});
