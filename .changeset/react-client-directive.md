---
'@dnd-kit/react': patch
---

Preserve the `'use client'` directive in the React build so Server Components can render `DragDropProvider` without a client wrapper.
