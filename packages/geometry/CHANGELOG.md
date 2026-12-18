# @dnd-kit/geometry

## 0.6.0

### Patch Changes

- [#2230](https://github.com/clauderic/dnd-kit/pull/2230) [`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370) Thanks [@clauderic](https://github.com/clauderic)! - Keep drag startup, queued movement, cancellation, and drop cleanup bound to the operation that owns them. Releasing the pointer before the next frame now includes the last queued move. When multiple listeners suspend a drop, all must resume before it proceeds, and any abort releases it.

  Reduce repeated layout reads and allocations in snapshots, position tracking, scroll measurement, and collision detection. Public event signatures, status values, and package exports are unchanged.

- Updated dependencies [[`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370)]:
  - @dnd-kit/state@0.6.0

## 0.5.4

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies [[`5fdff86`](https://github.com/clauderic/dnd-kit/commit/5fdff86cad4e18ce8a0990581762c4dfa7d9fd88)]:
  - @dnd-kit/state@0.5.3

## 0.5.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.5.0

## 0.4.0

### Patch Changes

- [#1971](https://github.com/clauderic/dnd-kit/pull/1971) [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa) Thanks [@clauderic](https://github.com/clauderic)! - Added LICENSE file to all published packages.

- Updated dependencies [[`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa)]:
  - @dnd-kit/state@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.3.0

## 0.2.4

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.2.0

## 0.1.21

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.21

## 0.1.20

### Patch Changes

- Updated dependencies [[`98d4cd4`](https://github.com/clauderic/dnd-kit/commit/98d4cd4047c56589cdf21067526426717bba01c4), [`32448ff`](https://github.com/clauderic/dnd-kit/commit/32448ff11eb3e86a28fc8f6ef7a8a3761e092412)]:
  - @dnd-kit/state@0.1.20

## 0.1.19

### Patch Changes

- Updated dependencies [[`d848327`](https://github.com/clauderic/dnd-kit/commit/d848327b242c6714b36207071ad30e6b4183e865)]:
  - @dnd-kit/state@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.15

## 0.1.14

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.13

## 0.1.12

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.11

## 0.1.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.10

## 0.1.9

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies [[`299389b`](https://github.com/clauderic/dnd-kit/commit/299389befcc747fe8d79231ba32f73afae88615e)]:
  - @dnd-kit/state@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.4

## 0.1.3

### Patch Changes

- [#1663](https://github.com/clauderic/dnd-kit/pull/1663) [`2522836`](https://github.com/clauderic/dnd-kit/commit/2522836fdb80520913ea35d94c6558bf7784afc9) Thanks [@github-actions](https://github.com/apps/github-actions)! - **Position**: Changed `velocity` to no longer be reactive as it is derived.

- Updated dependencies [[`8f91d91`](https://github.com/clauderic/dnd-kit/commit/8f91d9112608d2077c3b6c8fc939aa052606148c), [`9a0edf6`](https://github.com/clauderic/dnd-kit/commit/9a0edf64cbde1bd761f3650e043b6612e61a5fab), [`a9db4c7`](https://github.com/clauderic/dnd-kit/commit/a9db4c73467d9eda9f95fe5b582948c9fc735f57)]:
  - @dnd-kit/state@0.1.3

## 0.1.2

### Patch Changes

- [#1658](https://github.com/clauderic/dnd-kit/pull/1658) [`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Add new state management features:

  - Add `ValueHistory` class for tracking value changes over time
  - Add `enumerable` decorator for controlling property enumeration
  - Add `snapshot` utility for creating immutable copies of reactive objects
  - Refactor `Position` class to extend `ValueHistory` for better state tracking

- Updated dependencies [[`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a)]:
  - @dnd-kit/state@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.1

## 0.1.0

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.1.0

## 0.0.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.0.10

## 0.0.9

### Patch Changes

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`60e7297`](https://github.com/clauderic/dnd-kit/commit/60e72979850bfe4cbb8e2b2e2b8e84bce9edc9f5) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added `aspectRatio` property to `Shape` interface.

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`8ae7014`](https://github.com/clauderic/dnd-kit/commit/8ae70143bc404bff7678fa8e8390a640c16f2579) Thanks [@github-actions](https://github.com/apps/github-actions)! - - Added `corners` getter to `Rectangle` instances to retrieve the coordinates of all four corners.
  - Added `delta` static method to the `Rectangle` constructor which makes it easy to calculate the delta between a given reference point of both shapes.
- Updated dependencies []:
  - @dnd-kit/state@0.0.9

## 0.0.8

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.0.8

## 0.0.7

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.0.7

## 0.0.6

### Patch Changes

- [#1567](https://github.com/clauderic/dnd-kit/pull/1567) [`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0) Thanks [@chrisvxd](https://github.com/chrisvxd)! - Add source maps to output.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`71dc39f`](https://github.com/clauderic/dnd-kit/commit/71dc39fb2ec21b9a680238a91be419c71ecabe86) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added `velocity` property on `Position` interface to track the current velocity of position updates in the `x` and `y` axis.

- Updated dependencies [[`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0), [`b750c05`](https://github.com/clauderic/dnd-kit/commit/b750c05b4b14f5d9817dc07d974d40b74470e904)]:
  - @dnd-kit/state@0.0.6

## 0.0.5

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.0.5

## 0.0.4

### Patch Changes

- Updated dependencies [[`a4d9150`](https://github.com/clauderic/dnd-kit/commit/a4d91500124698abf58355592913f84d438faa3d)]:
  - @dnd-kit/state@0.0.4

## 0.0.3

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/state@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [[`6c84308`](https://github.com/clauderic/dnd-kit/commit/6c84308b45c55ca1324a5c752b0ec117235da9e2)]:
  - @dnd-kit/state@0.0.2
