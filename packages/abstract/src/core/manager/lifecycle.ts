import {batch, effect} from '@dnd-kit/state';
import {collisionState} from '../collision/state.ts';
import {Entity, type Draggable, type Droppable} from '../entities/index.ts';
import {actionState} from './completion.ts';
import {defaultPreventable} from './events.ts';
import type {DragDropManager} from './manager.ts';
import {StatusValue} from './status.ts';

// The public status stays unchanged while draining accepted input and while
// dragend is suspended. Only this machine can advance a session past either
// boundary. See model/DragLifecycle.tla for the interleavings.
type Phase = StatusValue | 'draining' | 'ended';

export class DragSession<T extends Draggable, U extends Droppable> {
  readonly controller = new AbortController();
  private phase: Phase = StatusValue.InitializationPending;
  private stopEvent?: Event;
  private skipDropAnimation = false;
  private dispose?: () => void;

  constructor(private readonly manager: DragDropManager<T, U>) {}

  private isCurrent(): boolean {
    return this.manager.dragOperation.controller === this.controller;
  }

  get acceptsInput(): boolean {
    return this.phase === StatusValue.Dragging && this.isCurrent();
  }

  start(nativeEvent?: Event): void {
    const {manager, controller} = this;
    const {dragOperation, monitor} = manager;
    const before = defaultPreventable({operation: dragOperation.snapshot()});
    monitor.dispatch('beforedragstart', before);

    if (before.defaultPrevented) {
      this.reset();
      return;
    }
    if (!this.isCurrent()) return;

    this.phase = StatusValue.Initializing;
    dragOperation.status.set(this.phase);
    if (controller.signal.aborted) return;

    manager.renderer.rendering.then(
      () => {
        if (
          !this.isCurrent() ||
          this.phase !== StatusValue.Initializing ||
          !dragOperation.status.initializing
        )
          return;
        try {
          batch(() => {
            this.phase = StatusValue.Dragging;
            dragOperation.status.set(this.phase);
            monitor.dispatch('dragstart', {
              nativeEvent,
              operation: dragOperation.snapshot(),
              cancelable: false,
            });
          });
        } catch (error) {
          this.stop(true);
          throw error;
        }
      },
      () => {
        this.stop(true);
      }
    );
  }

  stop(canceled: boolean, event?: Event): void {
    if (!this.isCurrent()) return;

    switch (this.phase) {
      case StatusValue.InitializationPending:
        this.reset();
        return;
      case StatusValue.Initializing:
      case StatusValue.Dragging:
        this.phase = 'draining';
        this.stopEvent = event;
        break;
      case 'draining':
        if (!canceled) return;
        break;
      default:
        return;
    }

    if (canceled) {
      this.finish(true);
      return;
    }

    const actions = actionState(this.manager);
    const collisions = collisionState(this.manager);
    const drain = (): void => {
      if (!this.isCurrent() || this.phase !== 'draining' || actions.pending)
        return;
      if (collisions.depth || Entity.pendingIdChanges)
        return queueMicrotask(drain);
      if (collisions.dirty) this.manager.collisionObserver.forceUpdate();
      collisions.flush?.();
      // A collision listener can start placement or invalidate the result.
      if (actions.pending) return;
      if (collisions.dirty || Entity.pendingIdChanges)
        return queueMicrotask(drain);
      this.finish(false);
    };

    actions.onIdle = drain;
    drain();
  }

  private finish(canceled: boolean): void {
    if (!this.isCurrent() || this.phase !== 'draining') return;
    this.phase = 'ended';
    const {dragOperation, monitor} = this.manager;
    actionState(this.manager).reset();
    // Both abort listeners and effects observing cancellation can synchronously
    // destroy the manager. Never update or notify a session after teardown.
    this.controller.abort();
    if (!this.isCurrent()) return;
    dragOperation.canceled = canceled;
    if (!this.isCurrent()) return;

    const holds: Promise<void>[] = [];
    try {
      monitor.dispatch('dragend', {
        nativeEvent: this.stopEvent,
        operation: dragOperation.snapshot(),
        canceled,
        suspend() {
          let resume!: () => void;
          let abort!: () => void;
          holds.push(
            new Promise<void>((resolve, reject) => {
              resume = resolve;
              abort = reject;
            })
          );
          return {resume, abort};
        },
        skipDropAnimation: () => {
          this.skipDropAnimation = true;
        },
      });
    } catch (error) {
      this.reset();
      throw error;
    } finally {
      if (holds.length) Promise.all(holds).then(this.drop, this.reset);
    }
    if (!holds.length) void this.drop();
  }

  private drop = async (): Promise<void> => {
    if (!this.isCurrent()) return;
    const {manager} = this;
    try {
      await manager.renderer.rendering;
      if (!this.isCurrent()) return;
      this.phase = StatusValue.Dropped;
      manager.dragOperation.dropAnimationSkipped = this.skipDropAnimation;
      manager.dragOperation.status.set(this.phase);
      if (!this.isCurrent()) return;
      const {source} = manager.dragOperation;
      if (source?.status === 'dropping') {
        this.dispose = effect(() => {
          if (source.status === 'idle') this.reset();
        });
        return;
      }
      await manager.renderer.rendering;
    } catch {
      // A failed renderer must still release the session.
    }
    this.reset();
  };

  reset = (): void => {
    if (!this.isCurrent()) return;
    this.phase = StatusValue.Idle;
    this.dispose?.();
    const {dragOperation} = this.manager;
    this.controller.abort();
    dragOperation.controller = undefined;
    collisionState(this.manager).reset();
    const actions = actionState(this.manager);
    actions.session = undefined;
    actions.reset();
    dragOperation.reset();
  };
}
