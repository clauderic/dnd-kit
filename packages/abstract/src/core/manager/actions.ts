import type {Coordinates} from '@dnd-kit/geometry';
import {batch, untracked} from '@dnd-kit/state';

import type {
  Draggable,
  Droppable,
  UniqueIdentifier,
} from '../entities/index.ts';

import type {DragDropManager} from './manager.ts';
import {defaultPreventable} from './events.ts';
import {DragSession} from './lifecycle.ts';
import {StatusValue} from './status.ts';
import {collisionState} from '../collision/state.ts';
import {
  actionState,
  dispatchWithCompletion,
  finishAction,
} from './completion.ts';

/**
 * Provides actions for controlling drag and drop operations.
 *
 * @template T - The type of draggable entities
 * @template U - The type of droppable entities
 * @template V - The type of drag and drop manager
 */
export class DragActions<
  T extends Draggable,
  U extends Droppable,
  V extends DragDropManager<T, U>,
> {
  /**
   * Creates a new instance of drag actions.
   *
   * @param manager - The drag and drop manager instance
   */
  constructor(private readonly manager: V) {}

  #render(
    controller: AbortController | undefined,
    source: UniqueIdentifier | null
  ) {
    const operation = this.manager.dragOperation;
    if (
      operation.controller !== controller ||
      controller?.signal.aborted ||
      operation.sourceIdentifier !== source
    )
      return Promise.resolve();
    return (actionState(this.manager).renderer ?? this.manager.renderer)
      .rendering;
  }

  /**
   * Sets the source of the drag operation.
   *
   * @param source - The draggable entity or its unique identifier
   */
  setDragSource(source: T | UniqueIdentifier) {
    const {dragOperation} = this.manager;
    dragOperation.sourceIdentifier =
      typeof source === 'string' || typeof source === 'number'
        ? source
        : source.id;
  }

  /**
   * Sets the target of the drop operation.
   *
   * @param identifier - The unique identifier of the droppable entity or null/undefined
   * @returns A promise that resolves to true if the drop was prevented
   */
  setDropTarget(
    identifier: UniqueIdentifier | null | undefined
  ): Promise<boolean> {
    return untracked(() => {
      const {dragOperation} = this.manager;
      const id = identifier ?? null;

      if (
        dragOperation.targetIdentifier === id ||
        dragOperation.controller?.signal.aborted
      ) {
        return Promise.resolve(false);
      }

      const state = collisionState(this.manager);
      const {controller, sourceIdentifier} = dragOperation;
      const receipt = state.applied;
      const consumesCollision =
        receipt?.target === id && receipt.acknowledgment == null;
      const {complete: release} = actionState(this.manager).begin();
      state.serial++;
      if (
        id != null &&
        id === dragOperation.sourceIdentifier &&
        state.applied &&
        state.applied.source === id &&
        state.applied.target !== id
      ) {
        state.applied.acknowledgment = id;
      }

      try {
        dragOperation.targetIdentifier = id;

        const event = defaultPreventable({
          operation: dragOperation.snapshot(),
        });

        const work =
          dragOperation.status.dragging && !controller?.signal.aborted
            ? dispatchWithCompletion(event, () =>
                this.manager.monitor.dispatch('dragover', event)
              )
            : undefined;
        const completion = finishAction(work, () =>
          this.#render(controller, sourceIdentifier)
        );

        return completion
          .then(() => event.defaultPrevented)
          .finally(() => {
            // A placement consumes the collision result produced by its own
            // layout as well as the result that requested it. Record that result
            // before reopening notification, but never consume newer input.
            try {
              if (
                consumesCollision &&
                receipt &&
                state.applied === receipt &&
                state.input === receipt.input &&
                dragOperation.sourceIdentifier === receipt.source
              ) {
                const {collisionObserver} = this.manager;
                if (state.dirty) collisionObserver.forceUpdate();
                receipt.target = collisionObserver.collisions[0]?.id ?? null;
                receipt.acknowledgment =
                  dragOperation.targetIdentifier ?? undefined;
              }
            } finally {
              release();
            }
          });
      } catch (error) {
        release();
        throw error;
      }
    });
  }

  /**
   * Starts a new drag operation.
   *
   * @param args - Configuration for the drag operation
   * @param args.event - The event that initiated the drag
   * @param args.source - The source draggable entity or its identifier
   * @param args.coordinates - The initial coordinates of the drag
   * @returns The controller for this drag, already aborted if startup was prevented
   * @throws {Error} If there is no drag source or another operation is active
   */
  start(args: {
    /** The event that initiated the drag. */
    event?: Event;
    /** The source draggable entity or its identifier. */
    source?: T | UniqueIdentifier;
    /** The initial coordinates of the drag. */
    coordinates: Coordinates;
  }): AbortController {
    return untracked(() => {
      const {dragOperation} = this.manager;

      if (!dragOperation.status.idle) {
        throw new Error(
          'Cannot start a drag operation while another is active'
        );
      }

      const actions = actionState(this.manager);
      const session = new DragSession<T, U>(this.manager);
      actions.session = session;
      const {controller} = session;
      dragOperation.controller = controller;
      controller.signal.addEventListener(
        'abort',
        () => untracked(() => session.stop(true)),
        {once: true}
      );
      collisionState(this.manager).reset();
      actions.reset();

      try {
        batch(() => {
          if (args.source != null) this.setDragSource(args.source);
          // The remount fallback may still refer to a preselected source.
          const source = dragOperation.source;
          if (!source || source.id !== dragOperation.sourceIdentifier) {
            throw new Error(
              'Cannot start a drag operation without a drag source'
            );
          }
          dragOperation.status.set(StatusValue.InitializationPending);
          dragOperation.shape = null;
          dragOperation.canceled = false;
          dragOperation.activatorEvent = args.event ?? null;
          dragOperation.position.reset(args.coordinates);
        });

        if (!controller.signal.aborted) session.start(args.event);
        return controller;
      } catch (error) {
        session.reset();
        throw error;
      }
    });
  }

  /**
   * Moves the dragged entity to a new position.
   *
   * @param args - Configuration for the move operation
   * @param args.by - Relative coordinates to move by
   * @param args.to - Absolute coordinates to move to
   * @param args.event - The event that triggered the move
   * @param args.cancelable - Whether the move can be canceled
   * @param args.propagate - Whether to dispatch dragmove events
   */
  move(args: {
    /** The relative coordinates to move by. */
    by?: Coordinates;
    /** The absolute coordinates to move to. */
    to?: Coordinates;
    /** The event that triggered the move. */
    event?: Event;
    /** Whether the move can be canceled. */
    cancelable?: boolean;
    /** Whether to propagate the dragmove event to the manager. */
    propagate?: boolean;
  }): void {
    return untracked(() => {
      const {dragOperation} = this.manager;
      const {status, controller} = dragOperation;
      const actions = actionState(this.manager);

      if (
        !status.dragging ||
        !controller ||
        controller.signal.aborted ||
        !actions.session?.acceptsInput
      ) {
        return;
      }

      const sourceId = dragOperation.sourceIdentifier;
      const sequence = ++actions.sequence;
      // Relative commands depend on the previous command's committed position.
      // Absolute pointer input stays independent and immediately observable.
      actions.input((release, appliedInput) => {
        // A queued command may have been overtaken while its predecessor
        // settled. Listeners can move items before the default write runs.
        if (
          sequence < actions.lastApplied ||
          controller.signal.aborted ||
          dragOperation.controller !== controller ||
          dragOperation.sourceIdentifier !== sourceId ||
          !status.dragging
        ) {
          release();
          return;
        }
        const event = defaultPreventable(
          {
            nativeEvent: args.event,
            operation: dragOperation.snapshot(),
            by: args.by,
            to: args.to,
          },
          args.cancelable ?? true
        );

        let failure: {error: unknown} | undefined;
        const apply = () => {
          try {
            if (
              failure ||
              event.defaultPrevented ||
              controller.signal.aborted ||
              dragOperation.controller !== controller ||
              dragOperation.sourceIdentifier !== sourceId ||
              sequence < actions.lastApplied
            ) {
              return;
            }

            const coordinates = args.to ?? {
              x: dragOperation.position.current.x + (args.by?.x ?? 0),
              y: dragOperation.position.current.y + (args.by?.y ?? 0),
            };

            // A deferred relative command may predate a newer pointer write.
            if (args.to) actions.lastApplied = sequence;
            dragOperation.position.current = coordinates;
          } finally {
            // Absolute input can select a target while its asynchronous listeners
            // finish. Relative commands keep the gate until their full completion.
            appliedInput();
            if (!work) {
              release();
            } else if (!args.to) {
              work.then(release, release);
            } else {
              const done = () => {
                try {
                  if (
                    dragOperation.controller === controller &&
                    dragOperation.sourceIdentifier === sourceId &&
                    !controller.signal.aborted &&
                    sequence === actions.lastApplied
                  ) {
                    collisionState(this.manager).finishPointerMove();
                  }
                } finally {
                  release();
                }
              };
              work.then(done, done);
            }
          }
        };

        // Reserve the write before dispatch. A listener may synchronously move
        // again. Defer all writes until it has had a chance to prevent default.
        const outermost = actions.writes.push(apply) === 1;
        const returnedWork =
          (args.propagate ?? true)
            ? dispatchWithCompletion(
                event,
                () => this.manager.monitor.dispatch('dragmove', event),
                (error) => {
                  failure = {error};
                }
              )
            : undefined;

        const work = returnedWork
          ? finishAction(returnedWork, () => this.#render(controller, sourceId))
          : undefined;
        if (outermost) {
          for (const write of actions.writes) queueMicrotask(write);
          actions.writes.length = 0;
        }
        // Preserve synchronous listener errors while retaining any work started
        // by earlier listeners until it settles.
        if (failure) throw failure.error;
      }, args.to == null);
    });
  }

  /**
   * Stops the current drag operation.
   *
   * @param args - Configuration for stopping the operation
   * @param args.event - The event that triggered the stop
   * @param args.canceled - Whether the operation was canceled
   * @remarks
   * This method:
   * - Dispatches a dragend event
   * - Allows suspension of the operation
   * - Handles cleanup of the operation state
   */
  stop(
    args: {
      /**
       * The event that triggered the stop.
       */
      event?: Event;
      /**
       * Whether the operation was canceled.
       *
       * @default false
       */
      canceled?: boolean;
    } = {}
  ): void {
    untracked(() =>
      actionState(this.manager).session?.stop(
        args.canceled ?? false,
        args.event
      )
    );
  }
}
