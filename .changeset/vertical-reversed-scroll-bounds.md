---
'@dnd-kit/dom': patch
---

Auto-scroll now scrolls up in containers whose vertical scroll origin is at the bottom, such as `flex-direction: column-reverse` lists. Their `scrollTop` runs from a negative value to `0`, so the scroll bounds treated them as already scrolled to the top.
