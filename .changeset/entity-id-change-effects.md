---
'@dnd-kit/abstract': patch
---

Fixed draggables and droppables leaking their effects (sensor bindings, observers and listeners) when their `id` changes while they are registered, including when two entities swap ids. The cleanup returned by `register()` now also unregisters an entity under its current `id`, so a `useDraggable` or `useDroppable` whose `id` changed is removed from the registry when it unmounts.
