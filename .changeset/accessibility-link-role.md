---
'@dnd-kit/dom': patch
---

The `Accessibility` plugin no longer sets `role="button"` and `aria-pressed` on draggable activators that are links (`<a href>`), so they keep their native `link` role.
