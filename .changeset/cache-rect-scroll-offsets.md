---
'@dnd-kit/core': patch
---

Read the scroll offsets of scrollable ancestors at most once per collision detection pass, instead of on every `top`, `bottom`, `left` and `right` read of each droppable rect.
