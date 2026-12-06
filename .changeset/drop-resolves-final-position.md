---
'@dnd-kit/core': patch
---

Resolve `over` in `onDragEnd` against the final position of the active draggable. When the pointer was released before React rendered the latest move, which is common in WebKit and on busy pages, the drop was resolved against a stale position and `over` pointed to the droppable the draggable had already left.
