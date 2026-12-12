# Checking drag lifecycles

From the repository root, run the following commands.

```sh
bun run build --filter='./packages/*'
bun run --cwd packages/abstract test:model
bun test packages
node --experimental-strip-types benchmarks/drag.mts
```

The model command runs the pinned `tla-ts` CLI through Bun. The first run downloads the tool. No model files or checker code ship in the library. Run the benchmark on Node 22.16 or newer, using the same Node and esbuild versions for both revisions. It reports browser ESM bundle sizes with React external, plus median elapsed times after three warmup samples. The timings isolate movement and a mostly empty collision grid. They do not measure browser frame rates.

## DragLifecycle

[DragSession](../src/core/manager/lifecycle.ts) owns one controller. The public status still exposes the original five values. Two additional phases coordinate work internally.

| Phase | Transition |
| --- | --- |
| Pending | Prevention or cancellation rolls back to idle. Acceptance begins initialization. |
| Initializing | Only the current render can publish dragstart. Stop can arrive first. |
| Dragging | Accept movement and placement. |
| Draining | Reject new movement. Let accepted work and final collision placement finish. Cancellation skips the wait. |
| Ended | Emit dragend once. Wait for every suspension to resume. Any abort releases the session. |
| Dropped | Wait for the final render or feedback animation, then return to idle. |

The model explores two successive drags, up to two outstanding actions per drag, and up to two suspensions. The job set is an independent check on the runtime pending count. Old jobs and render callbacks can arrive during the next session. The model splits the ended phase at the abort callback so it can check that teardown prevents a late dragend. The invariants check ownership, a single terminal event, pending counts, normal drop ordering, and suspension handling.

## Movement

[DragActions](../src/core/manager/actions.ts) reserves writes in dispatch order. [ActionState](../src/core/manager/completion.ts) serializes relative commands while allowing absolute pointer input to proceed. A newer applied absolute position supersedes older queued commands before listener dispatch and again before the deferred default write. Prevented absolute moves do not supersede earlier commands.

The model explores three commands, including prevention, queued writes, and delayed relative handlers. The model checks that listeners never receive a command older than the last committed absolute move. Its reference position applies each command immediately in issue order. Without the sequence guard, two relative steps followed by an absolute move to 30 can settle at 31. The [runtime tests](../tests/drag-lifecycle.test.ts) exercise all 64 command and prevention combinations as well as nested dispatch.

## DropCompletion

This model checks a keyboard release with two pending actions, a scroll and a target placement. A task ahead of the scroll in the shared frame can throw. Replacing the keyboard sensor can unlock automatic scrolling before the frame. A competing request must leave the accepted keyboard scroll intact. A second render can replace the first before it commits. The checks require the frame to settle every scroll, the normal drop to preserve the keyboard delta, and placement to wait for the latest render. Cancellation discards uncommitted work.

The [scheduler tests](../../dom/tests/scheduler.test.ts), [geometry tests](../../dom/tests/collision-geometry.test.ts), and [keyboard browser tests](../../../apps/stories/tests/sensor-lifecycle.spec.ts) exercise these interleavings in the implementation.

## Placement

A pointer move selects B and starts a placement. Its asynchronous handler can shift C under the pointer before or after the placement finishes. The model checks that the drop chooses the final hit while preserving an explicit sortable self-target. The [action tests](../tests/action-completion.test.ts) exercise both completion orders with deferred handlers.

These finite models check safety within their bounds. They abstract away DOM layout and user callback bodies. Progress still depends on external promises and suspension holders settling or being canceled.
