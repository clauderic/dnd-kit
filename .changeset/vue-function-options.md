---
'@dnd-kit/vue': patch
---

Pass function options (`collisionDetector`, `accept`, `plugins`, `modifiers`, `sensors`) through instead of calling them as getters, and keep `collisionDetector` in sync in `useSortable`.
