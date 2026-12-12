---
'@dnd-kit/abstract': patch
'@dnd-kit/collision': patch
'@dnd-kit/dom': patch
'@dnd-kit/geometry': patch
'@dnd-kit/state': patch
---

Keep drag startup, queued movement, cancellation, and drop cleanup bound to the operation that owns them. Releasing the pointer before the next frame now includes the last queued move. When multiple listeners suspend a drop, all must resume before it proceeds, and any abort releases it.

Reduce repeated layout reads and allocations in snapshots, position tracking, scroll measurement, and collision detection. Public event signatures, status values, and package exports are unchanged.
