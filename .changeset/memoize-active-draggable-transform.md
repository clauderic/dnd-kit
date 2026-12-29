---
'@dnd-kit/core': patch
---

Memoize the `ActiveDraggableContext` value in `DndContext` so that re-rendering `DndContext` without a change in transform (for example, while idle) no longer re-renders every consumer of that context.
