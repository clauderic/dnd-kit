import {isWindow} from '../type-guards/isWindow.ts';
import {isNode} from '../type-guards/isNode.ts';

export function getWindow(
  target: Event['target'] | null | undefined
): typeof window {
  if (!target) {
    return window;
  }

  if (isWindow(target)) {
    return target;
  }

  if (!isNode(target)) {
    return window;
  }

  // Only a document has a `defaultView`. Checking for the property instead of
  // the node type would also match elements that define their own
  // `defaultView`, such as a custom element with a property of that name.
  if (target.nodeType === Node.DOCUMENT_NODE) {
    return (target as Document).defaultView ?? window;
  }

  return target.ownerDocument?.defaultView ?? window;
}
