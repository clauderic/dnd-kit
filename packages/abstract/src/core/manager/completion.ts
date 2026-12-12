import {signal} from '@dnd-kit/state';
import type {Renderer} from './renderer.ts';
import type {DragSession} from './lifecycle.ts';
import type {DragDropManager} from './manager.ts';

// Action bookkeeping stays inside the abstract package. Neither plugins nor
// event objects carry a completion token or capability.
class ActionState {
  session?: DragSession<any, any>;
  renderer?: Renderer;

  // Normal drop drains all accepted work. Collision delivery only waits for
  // placement, relative commands, and absolute input's queued position write.
  pending = 0;
  pendingUpdates = signal(0);
  onIdle?: () => void;
  sequence = 0;
  lastApplied = 0;
  readonly writes: (() => void)[] = [];
  private inputs: (() => void)[] = [];

  input(
    callback: (complete: () => void, applied: () => void) => void,
    sequential: boolean
  ) {
    const action = this.begin();
    if (!sequential) return callback(action.complete, action.applied);

    const start = () =>
      callback(
        () => {
          action.complete();
          if (this.inputs[0] !== start) return;
          this.inputs.shift();
          const next = this.inputs[0];
          if (next)
            queueMicrotask(() => {
              if (this.inputs[0] !== next) return;
              // A deferred input no longer has a synchronous caller. Its failure
              // still cancels default movement and completes its action bookkeeping.
              try {
                next();
              } catch {}
            });
        },
        () => {}
      );
    this.inputs.push(start);
    if (this.inputs.length === 1) start();
  }

  begin() {
    // The queue doubles as a generation token. A late completion from a
    // canceled session cannot release work belonging to its successor.
    const {inputs, pendingUpdates} = this;
    this.pending++;
    pendingUpdates.value = pendingUpdates.peek() + 1;
    let updating = true;
    let done = false;
    const applied = () => {
      if (updating && this.inputs === inputs) {
        updating = false;
        pendingUpdates.value = pendingUpdates.peek() - 1;
      }
    };
    return {
      applied,
      complete: () => {
        applied();
        if (done || this.inputs !== inputs) return;
        done = true;
        this.pending--;
        if (!this.pending && this.onIdle) queueMicrotask(this.onIdle);
      },
    };
  }

  reset() {
    this.inputs.length = 0;
    this.inputs = [];
    this.pending = 0;
    this.sequence = 0;
    this.lastApplied = 0;
    this.onIdle = undefined;
    this.pendingUpdates.value = 0;
  }
}

const states = new WeakMap<DragDropManager<any, any>, ActionState>();

export function actionState(manager: DragDropManager<any, any>) {
  let state = states.get(manager);
  if (!state) {
    state = new ActionState();
    states.set(manager, state);
  }
  return state;
}

const dispatches = new WeakMap<object, Promise<unknown>[]>();

/** Record returned work only while an action is dispatching its own event. */
export function recordCompletion(event: object, result: unknown) {
  const pending = dispatches.get(event);
  if (
    pending &&
    result != null &&
    typeof (result as PromiseLike<unknown>).then === 'function'
  ) {
    pending.push(Promise.resolve(result));
  }
}

export function dispatchWithCompletion(
  event: object,
  dispatch: () => void,
  onError?: (error: unknown) => void
) {
  const pending: Promise<unknown>[] = [];
  dispatches.set(event, pending);
  try {
    dispatch();
  } catch (error) {
    pending.push(Promise.reject(error));
    onError?.(error);
  } finally {
    dispatches.delete(event);
  }
  if (pending.length) return pending;
}

export async function finishAction(
  work: Promise<unknown>[] = [],
  render: () => Promise<void>
) {
  // Observe all failures in the same turn. Wait for every sibling and the
  // initial render together, preserving listener order for error reporting.
  try {
    work.push(render());
  } catch (error) {
    work.push(Promise.reject(error));
  }
  const results = await Promise.allSettled(work);
  // Even a synchronous listener can start a render that is replaced while
  // pending. Keep collision delivery closed through the latest commit.
  try {
    await render();
  } catch (reason) {
    results.push({status: 'rejected', reason});
  }
  for (const result of results) {
    if (result.status === 'rejected') throw result.reason;
  }
}
