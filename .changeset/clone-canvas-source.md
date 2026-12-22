---
'@dnd-kit/dom': patch
---

Fix blank placeholders when a `<canvas>` element is itself the draggable. Cloning now also preserves the selected option of a `<select>` source, as it already did for nested fields.
