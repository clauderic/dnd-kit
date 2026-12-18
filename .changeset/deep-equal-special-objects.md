---
'@dnd-kit/state': patch
---

Fix `deepEqual` reporting distinct `Date`, `Map`, and `RegExp` values, and mismatched object types, as equal.
