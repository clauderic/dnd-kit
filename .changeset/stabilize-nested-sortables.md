---
'@dnd-kit/dom': patch
---

Prevent sortables from bouncing between groups when a dragged item overlaps a nested list from outside it. If a droppable with the group's ID wraps its items, the default sortable detector waits for the pointer to enter that group before using shape overlap to target its children from another group. Direct pointer hits and custom detectors keep their existing behavior.
