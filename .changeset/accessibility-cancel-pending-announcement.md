---
'@dnd-kit/dom': patch
---

Cancel a pending `dragover` or `dragmove` announcement of the `Accessibility` plugin on every `dragstart` and `dragend`, including when their announcement returns nothing or matches the current text, and when the plugin is destroyed. Previously the debounced announcement could still be written to the live region after the drop or after teardown.
