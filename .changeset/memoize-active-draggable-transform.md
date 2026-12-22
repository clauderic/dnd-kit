---
'@dnd-kit/core': patch
---

Reuse the `transform` value passed to `ActiveDraggableContext` while its `x`, `y`, `scaleX` and `scaleY` are unchanged, so consumers are not re-rendered and React does not re-propagate the context through the `DndContext` subtree on renders without drag movement.
