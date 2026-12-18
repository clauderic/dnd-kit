# @dnd-kit/collision

## 0.6.0

### Patch Changes

- [#2230](https://github.com/clauderic/dnd-kit/pull/2230) [`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370) Thanks [@clauderic](https://github.com/clauderic)! - Keep drag startup, queued movement, cancellation, and drop cleanup bound to the operation that owns them. Releasing the pointer before the next frame now includes the last queued move. When multiple listeners suspend a drop, all must resume before it proceeds, and any abort releases it.

  Reduce repeated layout reads and allocations in snapshots, position tracking, scroll measurement, and collision detection. Public event signatures, status values, and package exports are unchanged.

- [#2230](https://github.com/clauderic/dnd-kit/pull/2230) [`570202a`](https://github.com/clauderic/dnd-kit/commit/570202a48ad14e688c193b752c7bd0f6511cbf97) Thanks [@clauderic](https://github.com/clauderic)! - Prevent layout feedback from repeatedly changing collision targets in auto-height columns and nested sortable layouts, while preserving immediate direction changes.

  Default rectangular collision detection prefers the smallest target containing the pointer, keeping nested containers ahead of their parents when they resize. Explicit `pointerIntersection` retains center-distance ranking. The shape fallback uses the initial drag footprint translated by the resolved transform, and ranks intersecting shapes by distance to their nearest edge. Visual feedback can resize without admitting a different destination; explicit shape detectors and custom detectors continue to receive live geometry.

  Collision observation coalesces geometry and input changes, retains pending results through rendering and public suspension, and reconciles the latest accepted input before drop. DOM rendering now includes batched collision measurement, covering both synchronous placement commits and layout written by returned asynchronous handlers without sortable-specific measurement bookkeeping. Measurements also refresh on scroll events and project newly started ancestor animations without a cached animation list. Strict descendants of the dragged subtree are excluded from collision candidates. Clone feedback updates its child targets together with the cloned tree, so collisions never retain detached header proxies; the source root also maps to its layout placeholder when its drop target is a separate descendant.

  Promises returned directly from action-owned `dragmove` and `dragover` listeners now contribute to action completion. Target actions finish their handlers and rendering before another collision decision or normal drop; default pointer movement remains immediate and cancellation does not wait. Relative commands are sequenced inside the action layer. Completed target actions consume the collision result of their own layout so stationary nested-grid transfers cannot trigger another placement merely by changing that result. Keyboard commands finish as part of their original input without an extra synthetic `dragmove` for position compensation. Keyboard sorting prefers siblings within the highest collision-priority tier before considering other groups, and excludes the source itself even when its drop target is a separate header. Higher explicit priorities and cross-group fallback remain available. Application options, event fields, detector signatures, package exports, and the generic `Plugin` class are unchanged.

- Updated dependencies [[`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370), [`570202a`](https://github.com/clauderic/dnd-kit/commit/570202a48ad14e688c193b752c7bd0f6511cbf97)]:
  - @dnd-kit/abstract@0.6.0
  - @dnd-kit/geometry@0.6.0

## 0.5.4

### Patch Changes

- Updated dependencies [[`8928388`](https://github.com/clauderic/dnd-kit/commit/89283883d53acea07c0747ddca1f0f59b77690b4)]:
  - @dnd-kit/abstract@0.5.4
  - @dnd-kit/geometry@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.5.3
  - @dnd-kit/geometry@0.5.3

## 0.5.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.5.2
  - @dnd-kit/geometry@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`69987d5`](https://github.com/clauderic/dnd-kit/commit/69987d50452b18eeb47881c626c2ebdc5871c5a7)]:
  - @dnd-kit/abstract@0.5.1
  - @dnd-kit/geometry@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies [[`e4d1a7e`](https://github.com/clauderic/dnd-kit/commit/e4d1a7e2d93ed48a2b71232b47e9f9bdba43bb68)]:
  - @dnd-kit/abstract@0.5.0
  - @dnd-kit/geometry@0.5.0

## 0.4.0

### Patch Changes

- [#1971](https://github.com/clauderic/dnd-kit/pull/1971) [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa) Thanks [@clauderic](https://github.com/clauderic)! - Added LICENSE file to all published packages.

- Updated dependencies [[`cde61e4`](https://github.com/clauderic/dnd-kit/commit/cde61e4b4551f9094f44d9281f65028f85df9813), [`a5935e0`](https://github.com/clauderic/dnd-kit/commit/a5935e0ede16e05bddb2102c8850aa9c8754d1cc), [`462e435`](https://github.com/clauderic/dnd-kit/commit/462e43511966506367142146e23feb124d9c03eb), [`9b24dff`](https://github.com/clauderic/dnd-kit/commit/9b24dffde9a4b58140e5dd8c10e2766dabe42c00), [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa), [`8115a57`](https://github.com/clauderic/dnd-kit/commit/8115a57f1191af78dd641933af34c9c37f8dcb3c), [`e69387d`](https://github.com/clauderic/dnd-kit/commit/e69387d2906872310e56ecea4d75f7fa18db4f56), [`4e35963`](https://github.com/clauderic/dnd-kit/commit/4e35963d427d835285a1f10df96899502d327d68)]:
  - @dnd-kit/abstract@0.4.0
  - @dnd-kit/geometry@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.3.2
  - @dnd-kit/geometry@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [[`4341114`](https://github.com/clauderic/dnd-kit/commit/43411143063349caeded4f778923473624ce25cf)]:
  - @dnd-kit/abstract@0.3.1
  - @dnd-kit/geometry@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [[`6a59647`](https://github.com/clauderic/dnd-kit/commit/6a59647ebba2114b2e423f282ab25bf2ea40318d)]:
  - @dnd-kit/abstract@0.3.0
  - @dnd-kit/geometry@0.3.0

## 0.2.4

### Patch Changes

- [#1866](https://github.com/clauderic/dnd-kit/pull/1866) [`256432d`](https://github.com/clauderic/dnd-kit/commit/256432dec8823342765eebdb78ee791c25fea382) Thanks [@github-actions](https://github.com/apps/github-actions)! - **directionBiased**: Fix inverted logic to bias towards shapes above or below the drag operation shape.

- Updated dependencies [[`de27fbc`](https://github.com/clauderic/dnd-kit/commit/de27fbca9df12eece3cd53ccbbac34e0eaf113e1), [`be7cfe3`](https://github.com/clauderic/dnd-kit/commit/be7cfe3b6cf6a989aefd3e39fd145fe271942b3a)]:
  - @dnd-kit/abstract@0.2.4
  - @dnd-kit/geometry@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.2.3
  - @dnd-kit/geometry@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.2.2
  - @dnd-kit/geometry@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.2.1
  - @dnd-kit/geometry@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [[`e95a9c8`](https://github.com/clauderic/dnd-kit/commit/e95a9c8f448d6b339e0b6fd37546ac7cfdf18edb)]:
  - @dnd-kit/abstract@0.2.0
  - @dnd-kit/geometry@0.2.0

## 0.1.21

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.21
  - @dnd-kit/geometry@0.1.21

## 0.1.20

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.20
  - @dnd-kit/geometry@0.1.20

## 0.1.19

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.19
  - @dnd-kit/geometry@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.18
  - @dnd-kit/geometry@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.17
  - @dnd-kit/geometry@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.16
  - @dnd-kit/geometry@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.15
  - @dnd-kit/geometry@0.1.15

## 0.1.14

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.14
  - @dnd-kit/geometry@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.13
  - @dnd-kit/geometry@0.1.13

## 0.1.12

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.12
  - @dnd-kit/geometry@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.11
  - @dnd-kit/geometry@0.1.11

## 0.1.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.10
  - @dnd-kit/geometry@0.1.10

## 0.1.9

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.9
  - @dnd-kit/geometry@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.8
  - @dnd-kit/geometry@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.7
  - @dnd-kit/geometry@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies [[`7ceb799`](https://github.com/clauderic/dnd-kit/commit/7ceb799c7d214bc8223ec845357a0040c28ae40e)]:
  - @dnd-kit/abstract@0.1.6
  - @dnd-kit/geometry@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.5
  - @dnd-kit/geometry@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.1.4
  - @dnd-kit/geometry@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [[`6c9a9ea`](https://github.com/clauderic/dnd-kit/commit/6c9a9ea060095884c90c72cd5d6b73820467ec29), [`1bef872`](https://github.com/clauderic/dnd-kit/commit/1bef8722d515079f998dc0608084e1d853e74d3a), [`2522836`](https://github.com/clauderic/dnd-kit/commit/2522836fdb80520913ea35d94c6558bf7784afc9)]:
  - @dnd-kit/abstract@0.1.3
  - @dnd-kit/geometry@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [[`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a), [`4682570`](https://github.com/clauderic/dnd-kit/commit/4682570a6b80868af0e51b1bbbf902430117df43), [`f8d69b0`](https://github.com/clauderic/dnd-kit/commit/f8d69b01f4cf53fc368ef1fca9188c313192928d), [`d04e9a2`](https://github.com/clauderic/dnd-kit/commit/d04e9a2879fb00f092c3f8280c8081a48eebf193), [`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a)]:
  - @dnd-kit/geometry@0.1.2
  - @dnd-kit/abstract@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [[`f13cbc9`](https://github.com/clauderic/dnd-kit/commit/f13cbc978229844770d3c8aa03135e4352ee2532)]:
  - @dnd-kit/abstract@0.1.1
  - @dnd-kit/geometry@0.1.1

## 0.1.0

### Patch Changes

- Updated dependencies [[`00a33c9`](https://github.com/clauderic/dnd-kit/commit/00a33c99e777ab205a45309a4efc8b3560bafdaf)]:
  - @dnd-kit/abstract@0.1.0
  - @dnd-kit/geometry@0.1.0

## 0.0.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.0.10
  - @dnd-kit/geometry@0.0.10

## 0.0.9

### Patch Changes

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`3463da1`](https://github.com/clauderic/dnd-kit/commit/3463da1cac9f26e4b2ab3278ae52206bb99645e4) Thanks [@github-actions](https://github.com/apps/github-actions)! - Changed the `closestCorners` algorithm to use the corners of the drag operation shape instead of the center of the shape.

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`8ae7014`](https://github.com/clauderic/dnd-kit/commit/8ae70143bc404bff7678fa8e8390a640c16f2579) Thanks [@github-actions](https://github.com/apps/github-actions)! - - Added `corners` getter to `Rectangle` instances to retrieve the coordinates of all four corners.
  - Added `delta` static method to the `Rectangle` constructor which makes it easy to calculate the delta between a given reference point of both shapes.
- Updated dependencies [[`e36d954`](https://github.com/clauderic/dnd-kit/commit/e36d95420148659ba78bdbefd3a0a24ec5d02b8f), [`60e7297`](https://github.com/clauderic/dnd-kit/commit/60e72979850bfe4cbb8e2b2e2b8e84bce9edc9f5), [`b7f1cf8`](https://github.com/clauderic/dnd-kit/commit/b7f1cf8f9e15a285c45f896e092f61001335cdff), [`3e629cc`](https://github.com/clauderic/dnd-kit/commit/3e629cc81dbaf9d112c4f1d2c10c75eb6779cf4e), [`8ae7014`](https://github.com/clauderic/dnd-kit/commit/8ae70143bc404bff7678fa8e8390a640c16f2579), [`ce31da7`](https://github.com/clauderic/dnd-kit/commit/ce31da736ec5d4f48bab45430be7b57223d60ee7)]:
  - @dnd-kit/abstract@0.0.9
  - @dnd-kit/geometry@0.0.9

## 0.0.8

### Patch Changes

- Updated dependencies [[`c9716cf`](https://github.com/clauderic/dnd-kit/commit/c9716cf7b8b846faab451bd2f60c53c77d2d24ba), [`3ea0d31`](https://github.com/clauderic/dnd-kit/commit/3ea0d314649b186bfe0524d50145625da13a8787), [`3cf4db1`](https://github.com/clauderic/dnd-kit/commit/3cf4db126813ebe6ddfc025df5e42e9bfcfa9c38)]:
  - @dnd-kit/abstract@0.0.8
  - @dnd-kit/geometry@0.0.8

## 0.0.7

### Patch Changes

- Updated dependencies [[`c1dadef`](https://github.com/clauderic/dnd-kit/commit/c1dadef118f8f5f096d36dac314bfe317ea950ce), [`cef9b46`](https://github.com/clauderic/dnd-kit/commit/cef9b46c5ed017e6a601b1d0ee9d0f05b7bbd19f)]:
  - @dnd-kit/abstract@0.0.7
  - @dnd-kit/geometry@0.0.7

## 0.0.6

### Patch Changes

- [#1567](https://github.com/clauderic/dnd-kit/pull/1567) [`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0) Thanks [@chrisvxd](https://github.com/chrisvxd)! - Add source maps to output.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`69bfad7`](https://github.com/clauderic/dnd-kit/commit/69bfad7d795947987a4281f1a61f81b6a7839fe8) Thanks [@github-actions](https://github.com/apps/github-actions)! - Introduce `closestCorners` collision detection algorithm.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a8542de`](https://github.com/clauderic/dnd-kit/commit/a8542de56d39c3cd3b6ef981172a0782454295b2) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix issues with `collisionPriority` not being respected.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a6366f9`](https://github.com/clauderic/dnd-kit/commit/a6366f9e42836b4c5732141bf314489ede9f60cb) Thanks [@github-actions](https://github.com/apps/github-actions)! - Improve accuracy of `shapeIntersection` when there are multiple intersecting shapes.

- Updated dependencies [[`984b5ab`](https://github.com/clauderic/dnd-kit/commit/984b5ab7bec3145dedb9c9b3b560ffbf7e54b919), [`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0), [`a04d3f8`](https://github.com/clauderic/dnd-kit/commit/a04d3f88d380853b97585ab3b608561f7b02ce69), [`a8542de`](https://github.com/clauderic/dnd-kit/commit/a8542de56d39c3cd3b6ef981172a0782454295b2), [`f7458d9`](https://github.com/clauderic/dnd-kit/commit/f7458d9dc32824dbea3a6d5dfb29236f19a2c073), [`e70b29a`](https://github.com/clauderic/dnd-kit/commit/e70b29ae64837e424f7279c95112fb6e420c4dcc), [`4d1a030`](https://github.com/clauderic/dnd-kit/commit/4d1a0306c920ae064eb5b30c4c02961f50460c84), [`a5933d8`](https://github.com/clauderic/dnd-kit/commit/a5933d8607e63ed08818ffab43e858863cb35d47), [`a5a556a`](https://github.com/clauderic/dnd-kit/commit/a5a556abfeec1d78effb3e047f529555e444c020), [`96f28ef`](https://github.com/clauderic/dnd-kit/commit/96f28ef86adf95e77540732d39033c7f3fb0fd04), [`71dc39f`](https://github.com/clauderic/dnd-kit/commit/71dc39fb2ec21b9a680238a91be419c71ecabe86)]:
  - @dnd-kit/abstract@0.0.6
  - @dnd-kit/geometry@0.0.6

## 0.0.5

### Patch Changes

- Updated dependencies [[`e9be505`](https://github.com/clauderic/dnd-kit/commit/e9be5051b5c99e522fb6efd028d425220b171890)]:
  - @dnd-kit/abstract@0.0.5
  - @dnd-kit/geometry@0.0.5

## 0.0.4

### Patch Changes

- Updated dependencies [[`2ccc27c`](https://github.com/clauderic/dnd-kit/commit/2ccc27c566b13d6de46719d0ad5978d655261177), [`e0d80f5`](https://github.com/clauderic/dnd-kit/commit/e0d80f59c733b3adcf1fc89d29aa80257e7edd98), [`794cf2f`](https://github.com/clauderic/dnd-kit/commit/794cf2f4bdeeb57a197effb1df654c7c44cf34a3)]:
  - @dnd-kit/abstract@0.0.4
  - @dnd-kit/geometry@0.0.4

## 0.0.3

### Patch Changes

- Updated dependencies [[`5ccd5e6`](https://github.com/clauderic/dnd-kit/commit/5ccd5e668fb8d736ec3c195116559cb5c5684e80), [`886de33`](https://github.com/clauderic/dnd-kit/commit/886de33d0df851ebdcb3fcf2915f9623069b06d1)]:
  - @dnd-kit/abstract@0.0.3
  - @dnd-kit/geometry@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/abstract@0.0.2
  - @dnd-kit/geometry@0.0.2
