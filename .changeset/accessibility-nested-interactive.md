---
'@dnd-kit/dom': patch
---

Use `role="group"` instead of `role="button"` for draggable activators that contain nested interactive elements, avoiding invalid nested controls and omitting `aria-pressed` for those activators.
