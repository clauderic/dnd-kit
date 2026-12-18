# @dnd-kit/vue

## 0.6.0

### Patch Changes

- Updated dependencies [[`159fea7`](https://github.com/clauderic/dnd-kit/commit/159fea795c79280cee534888149642d91489f370), [`719ea89`](https://github.com/clauderic/dnd-kit/commit/719ea8912e40194a5bed2d4864801669c62234b7), [`570202a`](https://github.com/clauderic/dnd-kit/commit/570202a48ad14e688c193b752c7bd0f6511cbf97)]:
  - @dnd-kit/abstract@0.6.0
  - @dnd-kit/dom@0.6.0
  - @dnd-kit/state@0.6.0

## 0.5.4

### Patch Changes

- Updated dependencies [[`b40d16e`](https://github.com/clauderic/dnd-kit/commit/b40d16e04fe546f8f57f6f32dc898d9e7a471de1), [`7584056`](https://github.com/clauderic/dnd-kit/commit/7584056c6d7e7bfe54c096e2457ecd27fc2894c1), [`8928388`](https://github.com/clauderic/dnd-kit/commit/89283883d53acea07c0747ddca1f0f59b77690b4), [`e934aea`](https://github.com/clauderic/dnd-kit/commit/e934aea0593ecf0f8add74e87cd7c9aea114c3ff), [`504813a`](https://github.com/clauderic/dnd-kit/commit/504813afdef1c6379d3a0e3f7e7787e6f2330f77), [`f6d4d0d`](https://github.com/clauderic/dnd-kit/commit/f6d4d0d5c912a8312a12f09a8947d33466ca7558)]:
  - @dnd-kit/dom@0.5.4
  - @dnd-kit/abstract@0.5.4
  - @dnd-kit/state@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies [[`5fdff86`](https://github.com/clauderic/dnd-kit/commit/5fdff86cad4e18ce8a0990581762c4dfa7d9fd88)]:
  - @dnd-kit/state@0.5.3
  - @dnd-kit/abstract@0.5.3
  - @dnd-kit/dom@0.5.3

## 0.5.2

### Patch Changes

- Updated dependencies [[`73862f4`](https://github.com/clauderic/dnd-kit/commit/73862f4c2478c5fa45adb70b918879acd699f8d5), [`d51ca2a`](https://github.com/clauderic/dnd-kit/commit/d51ca2ae744729c86f0f010ee6ff7d7cb55c10ba)]:
  - @dnd-kit/dom@0.5.2
  - @dnd-kit/abstract@0.5.2
  - @dnd-kit/state@0.5.2

## 0.5.1

### Patch Changes

- [#2135](https://github.com/clauderic/dnd-kit/pull/2135) [`5185c8f`](https://github.com/clauderic/dnd-kit/commit/5185c8f75c087a9df5a240413fcd639e27f3a078) Thanks [@kimjunha1231](https://github.com/kimjunha1231)! - Fix missing state updates when draggable, droppable, or sortable properties are first read on a later render in React, Vue, Solid, and Svelte. Retain signal subscriptions across view updates and prevent update loops for getters that return new objects.

- [#2131](https://github.com/clauderic/dnd-kit/pull/2131) [`037663b`](https://github.com/clauderic/dnd-kit/commit/037663b51f7e0f1b1b89f8eef16397d3c5ace5e1) Thanks [@NektarTheo](https://github.com/NektarTheo)! - Respect `transition: null` in the React, Vue, Solid and Svelte sortable bindings. The bindings previously merged `defaultSortableTransition` before constructing or updating the core `Sortable`, which replaced an explicit `null` with the default transition, so sortable items kept animating. They now use the new `resolveSortableTransition` helper exported from `@dnd-kit/dom/sortable`, which preserves `null` while still merging partial transitions with the defaults.

- Updated dependencies [[`22a39ef`](https://github.com/clauderic/dnd-kit/commit/22a39ef766e671d395b4dc80a094fc81dac143f9), [`d3f965f`](https://github.com/clauderic/dnd-kit/commit/d3f965fbc4c73592830e581b828768dd7c1243af), [`69987d5`](https://github.com/clauderic/dnd-kit/commit/69987d50452b18eeb47881c626c2ebdc5871c5a7), [`e00be08`](https://github.com/clauderic/dnd-kit/commit/e00be08c9b0c4dc521328917ec1dc42661e4ac00), [`cf4fb8a`](https://github.com/clauderic/dnd-kit/commit/cf4fb8a24940821da096c910def84a4a9dddf780), [`d5071ec`](https://github.com/clauderic/dnd-kit/commit/d5071ec13dbceb08258b50b099987d362231e8e6), [`8a1c807`](https://github.com/clauderic/dnd-kit/commit/8a1c807b172c95efa83670682843735b4a79682b), [`bce5778`](https://github.com/clauderic/dnd-kit/commit/bce5778b8873b164fa287e8e59b64c56eddca2ae), [`037663b`](https://github.com/clauderic/dnd-kit/commit/037663b51f7e0f1b1b89f8eef16397d3c5ace5e1), [`3ff8588`](https://github.com/clauderic/dnd-kit/commit/3ff858831b398cc7012375c4eef132df1f30dbd6)]:
  - @dnd-kit/dom@0.5.1
  - @dnd-kit/abstract@0.5.1
  - @dnd-kit/state@0.5.1

## 0.5.0

### Minor Changes

- [#2058](https://github.com/clauderic/dnd-kit/pull/2058) [`2dd8d0e`](https://github.com/clauderic/dnd-kit/commit/2dd8d0e2ef9427f8fd21688a615b9c3189a596d8) Thanks [@timagixe](https://github.com/timagixe)! - Allow `useSortable`, `createSortable` and `Sortable` to disable dragging and dropping independently with a `disabled` object while preserving the existing boolean behavior.

### Patch Changes

- [#2052](https://github.com/clauderic/dnd-kit/pull/2052) [`ecb43d6`](https://github.com/clauderic/dnd-kit/commit/ecb43d6dc6b3fa9d0cd3472e3516de44122f6bbc) Thanks [@clauderic](https://github.com/clauderic)! - Fix `onUnmounted` warning in Vue `DragOverlay` by using `watchEffect`'s `onCleanup` callback instead of the `onUnmounted` lifecycle hook

- [#2043](https://github.com/clauderic/dnd-kit/pull/2043) [`a6bd445`](https://github.com/clauderic/dnd-kit/commit/a6bd4457b11a44d4e4f8b92bc1b7f47293af172f) Thanks [@clauderic](https://github.com/clauderic)! - Include sourcemap files in published packages. The build emits `.map` files alongside each entry point and writes `//# sourceMappingURL=...` comments into the bundles, but the `files` field in `package.json` did not list the maps, so they were excluded from the npm tarball. Bundlers attempting to load the referenced maps would fail with `ENOENT`, producing warnings (or build failures in strict CI setups).

- Updated dependencies [[`e4d1a7e`](https://github.com/clauderic/dnd-kit/commit/e4d1a7e2d93ed48a2b71232b47e9f9bdba43bb68), [`e25b1b1`](https://github.com/clauderic/dnd-kit/commit/e25b1b16c8a3c52d8329ab031d9283c2987cfcb1), [`00fd955`](https://github.com/clauderic/dnd-kit/commit/00fd955c859cd87c5334c18f13eedb1e92bb6ef6), [`e4792f3`](https://github.com/clauderic/dnd-kit/commit/e4792f3480eed6049ab74d7c786d6d72b36eb0a3), [`f23afe0`](https://github.com/clauderic/dnd-kit/commit/f23afe0b2f21d739c9300d1d4d35eb29b33021cb), [`2dd8d0e`](https://github.com/clauderic/dnd-kit/commit/2dd8d0e2ef9427f8fd21688a615b9c3189a596d8)]:
  - @dnd-kit/abstract@0.5.0
  - @dnd-kit/dom@0.5.0
  - @dnd-kit/state@0.5.0

## 0.4.0

### Minor Changes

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

- [#1971](https://github.com/clauderic/dnd-kit/pull/1971) [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa) Thanks [@clauderic](https://github.com/clauderic)! - Added LICENSE file to all published packages.

- [#1953](https://github.com/clauderic/dnd-kit/pull/1953) [`cdaebff`](https://github.com/clauderic/dnd-kit/commit/cdaebffb2826ec99a561ec699ef2fab7338a72cd) Thanks [@ImBaedin](https://github.com/ImBaedin)! - Fix sortable type narrowing so `isSortable(event.operation.source)` narrows to a sortable draggable with access to `initialIndex`, and re-export the drag event type aliases from `@dnd-kit/vue`.

- [#1985](https://github.com/clauderic/dnd-kit/pull/1985) [`ed65220`](https://github.com/clauderic/dnd-kit/commit/ed652205921de11cffc300682819db31742f79f0) Thanks [@tenianon](https://github.com/tenianon)! - fix: preserve DragDropProvider emits type in built declaration files

- Updated dependencies [[`4bc7e71`](https://github.com/clauderic/dnd-kit/commit/4bc7e7108373b1eb7eef0de832b25ca93ce7bf40), [`87bf1e6`](https://github.com/clauderic/dnd-kit/commit/87bf1e66fb7432735bb8d7ba84758d128df5ab18), [`521f760`](https://github.com/clauderic/dnd-kit/commit/521f7601b4a6c4b8654a85446744051c48d8ecc7), [`c001272`](https://github.com/clauderic/dnd-kit/commit/c00127288ca2ea7ecb8e8d9079f1b3a43db75362), [`cde61e4`](https://github.com/clauderic/dnd-kit/commit/cde61e4b4551f9094f44d9281f65028f85df9813), [`78af13b`](https://github.com/clauderic/dnd-kit/commit/78af13b8dc0ac0b0b0e74e8bae1ba03d81d2f31b), [`1328af8`](https://github.com/clauderic/dnd-kit/commit/1328af851069e267838102cbf5481ee26ceeddf0), [`532ae9b`](https://github.com/clauderic/dnd-kit/commit/532ae9bb516d964c5485f94adb408865296d9ed7), [`267c97c`](https://github.com/clauderic/dnd-kit/commit/267c97c1c757f02e54f112733f0ca9c98f8821ad), [`bfff7de`](https://github.com/clauderic/dnd-kit/commit/bfff7de1bf8020e7643adf45ca31c4c08f98501d), [`a5935e0`](https://github.com/clauderic/dnd-kit/commit/a5935e0ede16e05bddb2102c8850aa9c8754d1cc), [`462e435`](https://github.com/clauderic/dnd-kit/commit/462e43511966506367142146e23feb124d9c03eb), [`9b24dff`](https://github.com/clauderic/dnd-kit/commit/9b24dffde9a4b58140e5dd8c10e2766dabe42c00), [`8fc1962`](https://github.com/clauderic/dnd-kit/commit/8fc19626031c6e2b6592b99ff217323a9489defa), [`88d5ef9`](https://github.com/clauderic/dnd-kit/commit/88d5ef9776dd3b7469380bc05d1cbec72335ca31), [`8115a57`](https://github.com/clauderic/dnd-kit/commit/8115a57f1191af78dd641933af34c9c37f8dcb3c), [`688e00f`](https://github.com/clauderic/dnd-kit/commit/688e00fffb7535b8027a9c5947d006a875f42d16), [`cdaebff`](https://github.com/clauderic/dnd-kit/commit/cdaebffb2826ec99a561ec699ef2fab7338a72cd), [`e69387d`](https://github.com/clauderic/dnd-kit/commit/e69387d2906872310e56ecea4d75f7fa18db4f56), [`11ff2eb`](https://github.com/clauderic/dnd-kit/commit/11ff2eb1bc408468b77a29510133b2581b3d3111), [`7489265`](https://github.com/clauderic/dnd-kit/commit/74892651b32bc84e2f527a779257d946d923400d), [`4e35963`](https://github.com/clauderic/dnd-kit/commit/4e35963d427d835285a1f10df96899502d327d68), [`5a2ed80`](https://github.com/clauderic/dnd-kit/commit/5a2ed805ea9329b706241c940e509dc739732135)]:
  - @dnd-kit/dom@0.4.0
  - @dnd-kit/abstract@0.4.0
  - @dnd-kit/state@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [[`7260746`](https://github.com/clauderic/dnd-kit/commit/7260746b0930d51afb3098ef120bffd7d3aaea03)]:
  - @dnd-kit/dom@0.3.2
  - @dnd-kit/abstract@0.3.2
  - @dnd-kit/state@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [[`4341114`](https://github.com/clauderic/dnd-kit/commit/43411143063349caeded4f778923473624ce25cf)]:
  - @dnd-kit/abstract@0.3.1
  - @dnd-kit/dom@0.3.1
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

- [`68e44de`](https://github.com/clauderic/dnd-kit/commit/68e44deb6f824b38a58d9b4b1bd81e2efa9193f9) Thanks [@clauderic](https://github.com/clauderic)! - Add `isSortableOperation` type guard and export `SortableDraggable`/`SortableDroppable` types.

  `isSortableOperation(operation)` narrows a `DragOperationSnapshot` so that `source` is typed as `SortableDraggable` and `target` as `SortableDroppable`, providing typed access to sortable-specific properties like `index`, `initialIndex`, `group`, and `initialGroup`.

  Re-exported from all framework packages (`@dnd-kit/react/sortable`, `@dnd-kit/vue/sortable`, `@dnd-kit/svelte/sortable`, `@dnd-kit/solid/sortable`).

- [#1880](https://github.com/clauderic/dnd-kit/pull/1880) [`a53b4c7`](https://github.com/clauderic/dnd-kit/commit/a53b4c71f320c1a1447e55c147af4912c1a4fcf5) Thanks [@clauderic](https://github.com/clauderic)! - Add @dnd-kit/vue adapter package for Vue 3.5+

- [`570c2a9`](https://github.com/clauderic/dnd-kit/commit/570c2a972e5cc48c54c72b276c53604c9a277b50) Thanks [@clauderic](https://github.com/clauderic)! - Add `DragOverlay` component to `@dnd-kit/vue`.

### Patch Changes

- Updated dependencies [[`6a59647`](https://github.com/clauderic/dnd-kit/commit/6a59647ebba2114b2e423f282ab25bf2ea40318d), [`5d64078`](https://github.com/clauderic/dnd-kit/commit/5d640782702b74da8be38cbd1e29271d04781854), [`863ce2b`](https://github.com/clauderic/dnd-kit/commit/863ce2b74ec0f4d630f4b7036c363bc2e3d04f24), [`863ce2b`](https://github.com/clauderic/dnd-kit/commit/863ce2b74ec0f4d630f4b7036c363bc2e3d04f24), [`e8ae539`](https://github.com/clauderic/dnd-kit/commit/e8ae539abe05a1df41d45078b108167022ac9ef7), [`41d7e27`](https://github.com/clauderic/dnd-kit/commit/41d7e27edb30cea9940cd5c46c6fcc81f7b401a6), [`68e44de`](https://github.com/clauderic/dnd-kit/commit/68e44deb6f824b38a58d9b4b1bd81e2efa9193f9)]:
  - @dnd-kit/abstract@0.3.0
  - @dnd-kit/dom@0.3.0
  - @dnd-kit/state@0.3.0
