# @dnd-kit/abstract

## 0.6.0

### Minor Changes

- [#2230](https://github.com/clauderic/dnd-kit/pull/2230) [`570202a`](https://github.com/clauderic/dnd-kit/commit/570202a48ad14e688c193b752c7bd0f6511cbf97) Thanks [@clauderic](https://github.com/clauderic)! - Prevent layout feedback from repeatedly changing collision targets in auto-height columns and nested sortable layouts, while preserving immediate direction changes.

  Default rectangular collision detection prefers the smallest target containing the pointer, keeping nested containers ahead of their parents when they resize. Explicit `pointerIntersection` retains center-distance ranking. The shape fallback uses the initial drag footprint translated by the resolved transform, and ranks intersecting shapes by distance to their nearest edge. Visual feedback can resize without admitting a different destination; explicit shape detectors and custom detectors continue to receive live geometry.

  Collision observation coalesces geometry and input changes, retains pending results through rendering and public suspension, and reconciles the latest accepted input before drop. DOM rendering now includes batched collision measurement, covering both synchronous placement commits and layout written by returned asynchronous handlers without sortable-specific measurement bookkeeping. Measurements also refresh on scroll events and project newly started ancestor animations without a cached animation list. Strict descendants of the dragged subtree are excluded from collision candidates. Clone feedback updates its child targets together with the cloned tree, so collisions never retain detached header proxies; the source root also maps to its layout placeholder when its drop target is a separate descendant.

  Promises returned directly from action-owned `dragmove` and `dragover` listeners now contribute to action completion. Target actions finish their handlers and rendering before another collision decision or normal drop; default pointer movement remains immediate and cancellation does not wait. Relative commands are sequenced inside the action layer. Completed target actions consume the collision result of their own layout so stationary nested-grid transfers cannot trigger another placement merely by changing that result. Keyboard commands finish as part of their original input without an extra synthetic `dragmove` for position compensation. Keyboard sorting prefers siblings within the highest collision-priority tier before considering other groups, and excludes the source itself even when its drop target is a separate header. Higher explicit priorities and cross-group fallback remain available. Application options, event fields, detector signatures, package exports, and the generic `Plugin` class are unchanged.

### Patch Changes

- [#2230](https://github.com/clauderic/dnd-kit/pull/2230) [`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370) Thanks [@clauderic](https://github.com/clauderic)! - Keep drag startup, queued movement, cancellation, and drop cleanup bound to the operation that owns them. Releasing the pointer before the next frame now includes the last queued move. When multiple listeners suspend a drop, all must resume before it proceeds, and any abort releases it.

  Reduce repeated layout reads and allocations in snapshots, position tracking, scroll measurement, and collision detection. Public event signatures, status values, and package exports are unchanged.

- Updated dependencies [[`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370)]:
  - @dnd-kit/geometry@0.6.0
  - @dnd-kit/state@0.6.0

## 0.5.4

### Patch Changes

- [#2192](https://github.com/clauderic/dnd-kit/pull/2192) [`8928388`](https://github.com/clauderic/dnd-kit/commit/89283883d53acea07c0747ddca1f0f59b77690b4) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Register and unregister entities in constant time. `EntityRegistry` no longer copies its map and scans every entry on each call, so mounting or unmounting n entities is linear instead of quadratic. Readers are still notified on every change and still iterate a stable snapshot.

- Updated dependencies []:
  - @dnd-kit/geometry@0.5.4
  - @dnd-kit/state@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies [[`5fdff86`](https://github.com/clauderic/dnd-kit/commit/5fdff86cad4e18ce8a0990581762c4dfa7d9fd88)]:
  - @dnd-kit/state@0.5.3
  - @dnd-kit/geometry@0.5.3

## 0.5.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.5.2
  - @dnd-kit/state@0.5.2

## 0.5.1

### Patch Changes

- [#2149](https://github.com/clauderic/dnd-kit/pull/2149) [`69987d5`](https://github.com/clauderic/dnd-kit/commit/69987d50452b18eeb47881c626c2ebdc5871c5a7) Thanks [@ManiShah7](https://github.com/ManiShah7)! - Fix stale `initialIndex` and `initialGroup` on `Sortable` in `onBeforeDragStart` after the item has moved. Add an `initializationPending` getter to the drag operation status.

- Updated dependencies []:
  - @dnd-kit/geometry@0.5.1
  - @dnd-kit/state@0.5.1

## 0.5.0

### Patch Changes

- [#2067](https://github.com/clauderic/dnd-kit/pull/2067) [`e4d1a7e`](https://github.com/clauderic/dnd-kit/commit/e4d1a7e2d93ed48a2b71232b47e9f9bdba43bb68) Thanks [@Philipp91](https://github.com/Philipp91)! - Supply correct Options type in return type of plugin configurator()

- Updated dependencies []:
  - @dnd-kit/geometry@0.5.0
  - @dnd-kit/state@0.5.0

## 0.4.0

### Minor Changes

- [#1923](https://github.com/clauderic/dnd-kit/pull/1923) [`cde61e4`](https://github.com/clauderic/dnd-kit/commit/cde61e4b4551f9094f44d9281f65028f85df9813) Thanks [@clauderic](https://github.com/clauderic)! - Batch entity identity changes to prevent collision oscillation during virtualized sorting.

  When entities swap ids (e.g. as `react-window` recycles DOM nodes during a drag), multiple registry updates could fire in an interleaved order, causing the collision detector to momentarily see stale or duplicate entries and oscillate between targets.

  Entity `id` changes are now deferred to a microtask and flushed atomically in a single `batch()`, ensuring:

  - The collision notifier skips detection while id changes are pending
  - The registry cleans up ghost registrations (stale keys left behind after an id swap)

- [#1915](https://github.com/clauderic/dnd-kit/pull/1915) [`9b24dff`](https://github.com/clauderic/dnd-kit/commit/9b24dffde9a4b58140e5dd8c10e2766dabe42c00) Thanks [@clauderic](https://github.com/clauderic)! - Redesign event type system to follow the DOM EventMap pattern. Introduces `DragDropEventMap` for event object types and `DragDropEventHandlers` for event handler signatures, replacing the ambiguously named `DragDropEvents`. Event type aliases (`CollisionEvent`, `DragStartEvent`, etc.) now derive directly from `DragDropEventMap` rather than using `Parameters<>` extraction.

  ### Migration guide

  - **`DragDropEvents`** has been split into two types:
    - `DragDropEventMap` — maps event names to event object types (like `WindowEventMap`)
    - `DragDropEventHandlers` — maps event names to `(event, manager) => void` handler signatures
  - If you were importing `DragDropEvents` to type **event objects**, use `DragDropEventMap` instead:
    ```ts
    // Before
    type MyEvent = Parameters<DragDropEvents<D, P, M>['dragend']>[0];
    // After
    type MyEvent = DragDropEventMap<D, P, M>['dragend'];
    ```
  - If you were importing `DragDropEvents` to type **event handlers**, use `DragDropEventHandlers` instead:
    ```ts
    // Before
    const handler: DragDropEvents<D, P, M>['dragend'] = (event, manager) => {};
    // After
    const handler: DragDropEventHandlers<D, P, M>['dragend'] = (
      event,
      manager
    ) => {};
    ```
  - The `DragDropEvents` re-export from `@dnd-kit/react` and `@dnd-kit/solid` has been removed. Import `DragDropEventMap` or `DragDropEventHandlers` from `@dnd-kit/abstract` directly if needed.
  - Convenience aliases (`CollisionEvent`, `DragStartEvent`, `DragEndEvent`, etc.) are unchanged and continue to work as before.

- [#1938](https://github.com/clauderic/dnd-kit/pull/1938) [`e69387d`](https://github.com/clauderic/dnd-kit/commit/e69387d2906872310e56ecea4d75f7fa18db4f56) Thanks [@clauderic](https://github.com/clauderic)! - Added per-entity plugin configuration and moved `feedback` from the Draggable entity to the Feedback plugin.

  Draggable entities now accept a `plugins` property for per-entity plugin configuration, using the existing `Plugin.configure()` pattern. Plugins can read per-entity options via `source.pluginConfig(PluginClass)`.

  The `feedback` property (`'default' | 'move' | 'clone' | 'none'`) has been moved from the Draggable entity to `FeedbackOptions`. Drop animation can also now be configured per-draggable.

  Plugins listed in an entity's `plugins` array are auto-registered on the manager if not already present. The Sortable class now uses this generic mechanism instead of its own custom registration logic.

  ### Migration guide

  The `feedback` property has been moved from the draggable/sortable hook input to per-entity Feedback plugin configuration.

  **Before:**

  ```tsx
  import {FeedbackType} from '@dnd-kit/dom';

  useDraggable({id: 'item', feedback: 'clone'});
  useSortable({id: 'item', index: 0, feedback: 'clone'});
  ```

  **After:**

  ```tsx
  import {Feedback} from '@dnd-kit/dom';

  useDraggable({
    id: 'item',
    plugins: [Feedback.configure({feedback: 'clone'})],
  });
  useSortable({
    id: 'item',
    index: 0,
    plugins: (defaults) => [
      ...defaults,
      Feedback.configure({feedback: 'clone'}),
    ],
  });
  ```

  Drop animation can now be configured per-draggable:

  ```tsx
  useDraggable({
    id: 'item',
    plugins: [Feedback.configure({feedback: 'clone', dropAnimation: null})],
  });
  ```

### Patch Changes

- [#1982](https://github.com/clauderic/dnd-kit/pull/1982) [`a5935e0`](https://github.com/clauderic/dnd-kit/commit/a5935e0ede16e05bddb2102c8850aa9c8754d1cc) Thanks [@clauderic](https://github.com/clauderic)! - fix: ensure onDragStart fires before onDragOver when an element is both draggable and droppable

- [#1987](https://github.com/clauderic/dnd-kit/pull/1987) [`462e435`](https://github.com/clauderic/dnd-kit/commit/462e43511966506367142146e23feb124d9c03eb) Thanks [@clauderic](https://github.com/clauderic)! - fix: resolve DTS build errors with TypeScript 5.9 on Node 20

  Add explicit return type annotations to avoid `[dispose]` serialization failures during declaration emit, and fix `useRef` readonly errors for React 19 type compatibility.

- [#1971](https://github.com/clauderic/dnd-kit/pull/1971) [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa) Thanks [@clauderic](https://github.com/clauderic)! - Added LICENSE file to all published packages.

- [#1933](https://github.com/clauderic/dnd-kit/pull/1933) [`8115a57`](https://github.com/clauderic/dnd-kit/commit/8115a57f1191af78dd641933af34c9c37f8dcb3c) Thanks [@clauderic](https://github.com/clauderic)! - Fixed plugin registration order when deduplicating configured plugins.

  When a plugin was provided via `Plugin.configure()` alongside an internally-registered instance of the same plugin, the dedup logic would reorder it to the end of the registration list. This broke plugins like `Feedback` that resolve `StyleInjector` from the registry during construction, since `StyleInjector` would not yet be registered.

  This also prevented users from configuring `StyleInjector` with a CSP `nonce` without breaking drag feedback:

  ```ts
  plugins: (defaults) => [
    ...defaults,
    StyleInjector.configure({nonce: 'abc123'}),
  ];
  ```

- [#1936](https://github.com/clauderic/dnd-kit/pull/1936) [`4e35963`](https://github.com/clauderic/dnd-kit/commit/4e35963d427d835285a1f10df96899502d327d68) Thanks [@FreTimmerman](https://github.com/FreTimmerman)! - Infer type of source.data object from type argument

- Updated dependencies [[`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa)]:
  - @dnd-kit/geometry@0.4.0
  - @dnd-kit/state@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.3.2
  - @dnd-kit/state@0.3.2

## 0.3.1

### Patch Changes

- [#1899](https://github.com/clauderic/dnd-kit/pull/1899) [`4341114`](https://github.com/clauderic/dnd-kit/commit/43411143063349caeded4f778923473624ce25cf) Thanks [@hanneskuettner](https://github.com/hanneskuettner)! - Fix modifiers passed to `DragDropProvider` being silently destroyed before they could take effect. An array reference comparison in the modifier lifecycle effect always evaluated to true, causing manager-level modifier instances to be destroyed and reassigned in a broken state on every drag start.

- Updated dependencies []:
  - @dnd-kit/geometry@0.3.1
  - @dnd-kit/state@0.3.1

## 0.3.0

### Minor Changes

- [`6a59647`](https://github.com/clauderic/dnd-kit/commit/6a59647ebba2114b2e423f282ab25bf2ea40318d) Thanks [@clauderic](https://github.com/clauderic)! - Allow `plugins`, `sensors`, and `modifiers` to accept a function that receives the defaults, making it easy to extend or configure them without replacing the entire array.

  ```ts
  // Add a plugin alongside the defaults
  const manager = new DragDropManager({
    plugins: (defaults) => [...defaults, MyPlugin],
  });
  ```

  ```tsx
  // Configure a default plugin in React
  <DragDropProvider
    plugins={(defaults) => [
      ...defaults,
      Feedback.configure({dropAnimation: null}),
    ]}
  />
  ```

  Previously, passing `plugins`, `sensors`, or `modifiers` would replace the defaults entirely, requiring consumers to import and spread `defaultPreset`. The function form receives the default values as an argument, so consumers can add, remove, or configure individual entries without needing to know or maintain the full default list.

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.3.0
  - @dnd-kit/state@0.3.0

## 0.2.4

### Patch Changes

- [#1874](https://github.com/clauderic/dnd-kit/pull/1874) [`de27fbc`](https://github.com/clauderic/dnd-kit/commit/de27fbca9df12eece3cd53ccbbac34e0eaf113e1) Thanks [@clauderic](https://github.com/clauderic)! - Expose ergonomic type aliases for drag and drop event handlers: `CollisionEvent`, `BeforeDragStartEvent`, `DragStartEvent`, `DragMoveEvent`, `DragOverEvent`, and `DragEndEvent`. These types are re-exported from `@dnd-kit/dom` and `@dnd-kit/react` for convenience.

- [#1866](https://github.com/clauderic/dnd-kit/pull/1866) [`be7cfe3`](https://github.com/clauderic/dnd-kit/commit/be7cfe3b6cf6a989aefd3e39fd145fe271942b3a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix TypeScript type incompatibility when using abstract modifiers (`RestrictToVerticalAxis`, `RestrictToHorizontalAxis`, `SnapModifier`) with DOM or React `DragDropManager`. The `AxisModifier` and `SnapModifier` classes no longer over-constrain their generic manager type parameter.

- Updated dependencies []:
  - @dnd-kit/geometry@0.2.4
  - @dnd-kit/state@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.2.3
  - @dnd-kit/state@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.2.2
  - @dnd-kit/state@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.2.1
  - @dnd-kit/state@0.2.1

## 0.2.0

### Minor Changes

- [#1821](https://github.com/clauderic/dnd-kit/pull/1821) [`e95a9c8`](https://github.com/clauderic/dnd-kit/commit/e95a9c8f448d6b339e0b6fd37546ac7cfdf18edb) Thanks [@clauderic](https://github.com/clauderic)! - - Added `ActivationController` and `ActivationConstraint` primitives for input activation orchestration.
  - Exported `ActivationConstraints<E extends Event>` type for composing multiple constraints.

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.2.0
  - @dnd-kit/state@0.2.0

## 0.1.21

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.21
  - @dnd-kit/state@0.1.21

## 0.1.20

### Patch Changes

- Updated dependencies [[`98d4cd4`](https://github.com/clauderic/dnd-kit/commit/98d4cd4047c56589cdf21067526426717bba01c4), [`32448ff`](https://github.com/clauderic/dnd-kit/commit/32448ff11eb3e86a28fc8f6ef7a8a3761e092412)]:
  - @dnd-kit/state@0.1.20
  - @dnd-kit/geometry@0.1.20

## 0.1.19

### Patch Changes

- Updated dependencies [[`d848327`](https://github.com/clauderic/dnd-kit/commit/d848327b242c6714b36207071ad30e6b4183e865)]:
  - @dnd-kit/state@0.1.19
  - @dnd-kit/geometry@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.18
  - @dnd-kit/state@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.17
  - @dnd-kit/state@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.16
  - @dnd-kit/state@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.15
  - @dnd-kit/state@0.1.15

## 0.1.14

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.14
  - @dnd-kit/state@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.13
  - @dnd-kit/state@0.1.13

## 0.1.12

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.12
  - @dnd-kit/state@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.11
  - @dnd-kit/state@0.1.11

## 0.1.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.10
  - @dnd-kit/state@0.1.10

## 0.1.9

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.9
  - @dnd-kit/state@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.8
  - @dnd-kit/state@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.7
  - @dnd-kit/state@0.1.7

## 0.1.6

### Patch Changes

- [#1671](https://github.com/clauderic/dnd-kit/pull/1671) [`7ceb799`](https://github.com/clauderic/dnd-kit/commit/7ceb799c7d214bc8223ec845357a0040c28ae40e) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix shape snapshotting in DragOperation

  - Ensure shape is properly snapshotted when creating operation state snapshot

- Updated dependencies [[`299389b`](https://github.com/clauderic/dnd-kit/commit/299389befcc747fe8d79231ba32f73afae88615e)]:
  - @dnd-kit/state@0.1.6
  - @dnd-kit/geometry@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.5
  - @dnd-kit/state@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.4
  - @dnd-kit/state@0.1.4

## 0.1.3

### Patch Changes

- [#1663](https://github.com/clauderic/dnd-kit/pull/1663) [`6c9a9ea`](https://github.com/clauderic/dnd-kit/commit/6c9a9ea060095884c90c72cd5d6b73820467ec29) Thanks [@github-actions](https://github.com/apps/github-actions)! - Prevent race conditions in `dragOperation` when `actions.stop()` is invoked before `actions.start()` has completed.

- [#1663](https://github.com/clauderic/dnd-kit/pull/1663) [`1bef872`](https://github.com/clauderic/dnd-kit/commit/1bef8722d515079f998dc0608084e1d853e74d3a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Improve drag operation control by:

  - Introducing `AbortController` for better operation lifecycle management
  - Remove `requestAnimationFram()` from `start()` action
  - Replacing boolean returns with proper abort control
  - Ensure proper cleanup of drag operations
  - Improving status handling and initialization checks
  - Making feedback plugin respect operation initialization state

- Updated dependencies [[`8f91d91`](https://github.com/clauderic/dnd-kit/commit/8f91d9112608d2077c3b6c8fc939aa052606148c), [`2522836`](https://github.com/clauderic/dnd-kit/commit/2522836fdb80520913ea35d94c6558bf7784afc9), [`9a0edf6`](https://github.com/clauderic/dnd-kit/commit/9a0edf64cbde1bd761f3650e043b6612e61a5fab), [`a9db4c7`](https://github.com/clauderic/dnd-kit/commit/a9db4c73467d9eda9f95fe5b582948c9fc735f57)]:
  - @dnd-kit/state@0.1.3
  - @dnd-kit/geometry@0.1.3

## 0.1.2

### Patch Changes

- [#1658](https://github.com/clauderic/dnd-kit/pull/1658) [`4682570`](https://github.com/clauderic/dnd-kit/commit/4682570a6b80868af0e51b1bbbf902430117df43) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix handling of aborted drag operations across sensors. The `start` method now returns a boolean to indicate whether the operation was aborted, allowing sensors to properly clean up when a drag operation is prevented. This affects the Keyboard and Pointer sensors, ensuring they properly handle cases where `beforeDragStart` events are prevented.

- [#1658](https://github.com/clauderic/dnd-kit/pull/1658) [`f8d69b0`](https://github.com/clauderic/dnd-kit/commit/f8d69b01f4cf53fc368ef1fca9188c313192928d) Thanks [@github-actions](https://github.com/apps/github-actions)! - Allow `actions.start()` to optionally receive a `source` as input.

- [#1658](https://github.com/clauderic/dnd-kit/pull/1658) [`d04e9a2`](https://github.com/clauderic/dnd-kit/commit/d04e9a2879fb00f092c3f8280c8081a48eebf193) Thanks [@github-actions](https://github.com/apps/github-actions)! - Prevent starting a new drag operation while another one is active by adding a status check in the drag operation manager. This change throws an error if an attempt is made to start a drag operation while another one is in progress.

- [#1658](https://github.com/clauderic/dnd-kit/pull/1658) [`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Refactor the drag operation system to improve code organization and maintainability:

  - Split `dragOperation.ts` into multiple focused files:
    - `operation.ts` - Core drag operation logic
    - `status.ts` - Status management
    - `actions.ts` - Drag actions
  - Update imports and exports to reflect new file structure
  - Improve type definitions and exports

- Updated dependencies [[`ee55f58`](https://github.com/clauderic/dnd-kit/commit/ee55f582f92dc42cc6eea9ad7492fc782ca6455a)]:
  - @dnd-kit/state@0.1.2
  - @dnd-kit/geometry@0.1.2

## 0.1.1

### Patch Changes

- [#1656](https://github.com/clauderic/dnd-kit/pull/1656) [`f13cbc9`](https://github.com/clauderic/dnd-kit/commit/f13cbc978229844770d3c8aa03135e4352ee2532) Thanks [@github-actions](https://github.com/apps/github-actions)! - Add a new `initialization-pending` status to the drag operation lifecycle. This status is set after a dragOperation is initiated but before the `beforedragstart` event fires, which allows consumers to prevent a drag operation from being initialized. This provides better control over the drag operation lifecycle and enables cancellation of drag operations before they are initialized.

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.1
  - @dnd-kit/state@0.1.1

## 0.1.0

### Minor Changes

- [#1650](https://github.com/clauderic/dnd-kit/pull/1650) [`00a33c9`](https://github.com/clauderic/dnd-kit/commit/00a33c99e777ab205a45309a4efc8b3560bafdaf) Thanks [@MateusJabour](https://github.com/MateusJabour)! - Adds new `data` property to `Collision` type

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.1.0
  - @dnd-kit/state@0.1.0

## 0.0.10

### Patch Changes

- Updated dependencies []:
  - @dnd-kit/geometry@0.0.10
  - @dnd-kit/state@0.0.10

## 0.0.9

### Patch Changes

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`e36d954`](https://github.com/clauderic/dnd-kit/commit/e36d95420148659ba78bdbefd3a0a24ec5d02b8f) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added `nativeEvent` property to `dragstart`, `dragmove` and `dragend` events. This can be used to distinguish user triggered events from sensor triggered events, as user or plugin triggered events will typically not have an associated `event` attached.

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`b7f1cf8`](https://github.com/clauderic/dnd-kit/commit/b7f1cf8f9e15a285c45f896e092f61001335cdff) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fixed a bug in the `CollisionObserver` where the initial set of collisions when a drag operation is initiated were not being set and notified.

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`3e629cc`](https://github.com/clauderic/dnd-kit/commit/3e629cc81dbaf9d112c4f1d2c10c75eb6779cf4e) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added the option to trigger `move` actions that are not propagated to `dragmove` listeners. This can be useful when firing a `dragmove` action in response to another `dragmove` event to avoid an infinite loop.

- [#1600](https://github.com/clauderic/dnd-kit/pull/1600) [`ce31da7`](https://github.com/clauderic/dnd-kit/commit/ce31da736ec5d4f48bab45430be7b57223d60ee7) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added `dragOperation.shape.initial` to the list of dependencies that cause the `transform` and `modifiers` to be re-calculated.

- Updated dependencies [[`60e7297`](https://github.com/clauderic/dnd-kit/commit/60e72979850bfe4cbb8e2b2e2b8e84bce9edc9f5), [`8ae7014`](https://github.com/clauderic/dnd-kit/commit/8ae70143bc404bff7678fa8e8390a640c16f2579)]:
  - @dnd-kit/geometry@0.0.9
  - @dnd-kit/state@0.0.9

## 0.0.8

### Patch Changes

- [#1598](https://github.com/clauderic/dnd-kit/pull/1598) [`c9716cf`](https://github.com/clauderic/dnd-kit/commit/c9716cf7b8b846faab451bd2f60c53c77d2d24ba) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added `isDragging` and `isDropping` properties to `draggable` and `sortable` instances.

- [#1598](https://github.com/clauderic/dnd-kit/pull/1598) [`3ea0d31`](https://github.com/clauderic/dnd-kit/commit/3ea0d314649b186bfe0524d50145625da13a8787) Thanks [@github-actions](https://github.com/apps/github-actions)! - Added optional `register` argument to instances of `Entity` to disable automatic registration of instances that have a manager supplied on initialization.

- [#1597](https://github.com/clauderic/dnd-kit/pull/1597) [`3cf4db1`](https://github.com/clauderic/dnd-kit/commit/3cf4db126813ebe6ddfc025df5e42e9bfcfa9c38) Thanks [@clauderic](https://github.com/clauderic)! - Added the `registerEffect` method that can be invoked by sub-classes that extend the base `Plugin` class to register effects and automatically dispose of them when the plugin instance is destroyed.

- Updated dependencies []:
  - @dnd-kit/geometry@0.0.8
  - @dnd-kit/state@0.0.8

## 0.0.7

### Patch Changes

- [#1592](https://github.com/clauderic/dnd-kit/pull/1592) [`c1dadef`](https://github.com/clauderic/dnd-kit/commit/c1dadef118f8f5f096d36dac314bfe317ea950ce) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fire a cancelled `dragend` event when a drag operation is interrupted by the `DragDropManager` being destroyed during an operation.

- [#1592](https://github.com/clauderic/dnd-kit/pull/1592) [`cef9b46`](https://github.com/clauderic/dnd-kit/commit/cef9b46c5ed017e6a601b1d0ee9d0f05b7bbd19f) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix global modifiers set on `DragDropManager` / `<DragDropProvider>` being destroyed after the first drag operation.

- Updated dependencies []:
  - @dnd-kit/geometry@0.0.7
  - @dnd-kit/state@0.0.7

## 0.0.6

### Patch Changes

- [#1553](https://github.com/clauderic/dnd-kit/pull/1553) [`984b5ab`](https://github.com/clauderic/dnd-kit/commit/984b5ab7bec3145dedb9c9b3b560ffbf7e54b919) Thanks [@chrisvxd](https://github.com/chrisvxd)! - Reconfigure the manager when the input changes.

- [#1567](https://github.com/clauderic/dnd-kit/pull/1567) [`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0) Thanks [@chrisvxd](https://github.com/chrisvxd)! - Add source maps to output.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a04d3f8`](https://github.com/clauderic/dnd-kit/commit/a04d3f88d380853b97585ab3b608561f7b02ce69) Thanks [@github-actions](https://github.com/apps/github-actions)! - Rework how collisions are detected and how the position of elements is observed using a new `PositionObserver`.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a8542de`](https://github.com/clauderic/dnd-kit/commit/a8542de56d39c3cd3b6ef981172a0782454295b2) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix issues with `collisionPriority` not being respected.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`f7458d9`](https://github.com/clauderic/dnd-kit/commit/f7458d9dc32824dbea3a6d5dfb29236f19a2c073) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fixed a bug where the `accept` function of `Droppable` was never invoked if the `draggable` did not have a `type` set.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`e70b29a`](https://github.com/clauderic/dnd-kit/commit/e70b29ae64837e424f7279c95112fb6e420c4dcc) Thanks [@github-actions](https://github.com/apps/github-actions)! - Make sure the generic for `DragDropManager` is passed through to `Entity` so that the `manager` reference on classes extending `Entity` is strongly typed.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`4d1a030`](https://github.com/clauderic/dnd-kit/commit/4d1a0306c920ae064eb5b30c4c02961f50460c84) Thanks [@github-actions](https://github.com/apps/github-actions)! - Make sure the cleanup function of effects is invoked when registering a new instance with the same `id` before the old instance has been unregistered.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a5933d8`](https://github.com/clauderic/dnd-kit/commit/a5933d8607e63ed08818ffab43e858863cb35d47) Thanks [@github-actions](https://github.com/apps/github-actions)! - Move responsibility from `CollisionObserver` to `CollisionNotifier` to check if the previous collisions are equal to the next collisions.

- [#1454](https://github.com/clauderic/dnd-kit/pull/1454) [`a5a556a`](https://github.com/clauderic/dnd-kit/commit/a5a556abfeec1d78effb3e047f529555e444c020) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fixed React lifecycle regressions related to StrictMode.

- [#1448](https://github.com/clauderic/dnd-kit/pull/1448) [`96f28ef`](https://github.com/clauderic/dnd-kit/commit/96f28ef86adf95e77540732d39033c7f3fb0fd04) Thanks [@lfades](https://github.com/lfades)! - Allow entities to receive a new id during the lifecycle of the entity

- Updated dependencies [[`081b7f2`](https://github.com/clauderic/dnd-kit/commit/081b7f2a11da2aad8ce3da7f0579974415d1fdf0), [`b750c05`](https://github.com/clauderic/dnd-kit/commit/b750c05b4b14f5d9817dc07d974d40b74470e904), [`71dc39f`](https://github.com/clauderic/dnd-kit/commit/71dc39fb2ec21b9a680238a91be419c71ecabe86)]:
  - @dnd-kit/geometry@0.0.6
  - @dnd-kit/state@0.0.6

## 0.0.5

### Patch Changes

- [`e9be505`](https://github.com/clauderic/dnd-kit/commit/e9be5051b5c99e522fb6efd028d425220b171890) Thanks [@clauderic](https://github.com/clauderic)! - Fix lifecycle of local modifiers now that it's possible to initialize a Draggable instance without a manager instance.

- Updated dependencies []:
  - @dnd-kit/geometry@0.0.5
  - @dnd-kit/state@0.0.5

## 0.0.4

### Patch Changes

- [#1443](https://github.com/clauderic/dnd-kit/pull/1443) [`2ccc27c`](https://github.com/clauderic/dnd-kit/commit/2ccc27c566b13d6de46719d0ad5978d655261177) Thanks [@clauderic](https://github.com/clauderic)! - Added `status` property to draggable instances to know the current status of a draggable instance. Useful to know if an instance is being dropped.

- [#1443](https://github.com/clauderic/dnd-kit/pull/1443) [`e0d80f5`](https://github.com/clauderic/dnd-kit/commit/e0d80f59c733b3adcf1fc89d29aa80257e7edd98) Thanks [@clauderic](https://github.com/clauderic)! - Refactor the lifecycle to allow `manager` to be optional and provided later during the lifecycle of `draggable` / `droppable` / `sortable` instances.

- [#1443](https://github.com/clauderic/dnd-kit/pull/1443) [`794cf2f`](https://github.com/clauderic/dnd-kit/commit/794cf2f4bdeeb57a197effb1df654c7c44cf34a3) Thanks [@clauderic](https://github.com/clauderic)! - Removed `options` and `options.register` from `Entity` base class. Passing an `undefined` manager when instantiating `Draggable` and `Droppable` now has the same effect.

- Updated dependencies [[`a4d9150`](https://github.com/clauderic/dnd-kit/commit/a4d91500124698abf58355592913f84d438faa3d)]:
  - @dnd-kit/state@0.0.4
  - @dnd-kit/geometry@0.0.4

## 0.0.3

### Patch Changes

- [#1440](https://github.com/clauderic/dnd-kit/pull/1440) [`5ccd5e6`](https://github.com/clauderic/dnd-kit/commit/5ccd5e668fb8d736ec3c195116559cb5c5684e80) Thanks [@clauderic](https://github.com/clauderic)! - Add the ability for modifiers to be set dynamically on the `Draggable` instances

- [#1440](https://github.com/clauderic/dnd-kit/pull/1440) [`886de33`](https://github.com/clauderic/dnd-kit/commit/886de33d0df851ebdcb3fcf2915f9623069b06d1) Thanks [@clauderic](https://github.com/clauderic)! - Introduced `SnapModifier` to snap to grid

- Updated dependencies []:
  - @dnd-kit/geometry@0.0.3
  - @dnd-kit/state@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [[`6c84308`](https://github.com/clauderic/dnd-kit/commit/6c84308b45c55ca1324a5c752b0ec117235da9e2)]:
  - @dnd-kit/state@0.0.2
  - @dnd-kit/geometry@0.0.2
