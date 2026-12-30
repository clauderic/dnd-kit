---
'@dnd-kit/react': patch
'@dnd-kit/vue': patch
'@dnd-kit/svelte': patch
---

Keep `collisionPriority` in sync in `useDroppable` and `createDroppable` when it changes after mount.
