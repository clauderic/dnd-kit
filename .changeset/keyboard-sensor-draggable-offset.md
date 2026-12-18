---
'@dnd-kit/dom': patch
---

`KeyboardSensor` now moves by the `offset` configured on a draggable's own sensors, instead of ignoring it. A draggable's own sensors no longer reset the options of the sensors configured on the manager for every other draggable, and a draggable listing a sensor without options now uses the manager's options for it.
