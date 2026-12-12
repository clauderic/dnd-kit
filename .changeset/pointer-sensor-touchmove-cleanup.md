---
'@dnd-kit/dom': patch
---

Remove the window `touchmove` listener added by `PointerSensor` once the last binding for that window unbinds, instead of leaving a non-passive listener on the window for the life of the page.
