---
'@dnd-kit/dom': patch
---

Fixed `getWindow` returning the `defaultView` property of any node that has one. Elements that define their own `defaultView` property, such as custom elements, are now resolved through their owner document, so drags that start inside them no longer throw.
