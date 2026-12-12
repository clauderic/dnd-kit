import {untracked} from '@dnd-kit/state';
import type {Coordinates} from '@dnd-kit/geometry';
import type {UniqueIdentifier} from '../entities/index.ts';
import {actionState} from '../manager/completion.ts';
import type {DragDropManager} from '../manager/index.ts';

/** Internal coordination; deliberately absent from the package exports. */
export class CollisionState {
  constructor(private readonly manager: DragDropManager<any, any>) {}
  generation = 0;
  input = 0;
  dirty = false;
  position: Coordinates | undefined;
  transform: Coordinates | undefined;
  serial = 0;
  applied?: {
    input: number;
    source: UniqueIdentifier | null;
    target: UniqueIdentifier | null;
    acknowledgment?: UniqueIdentifier;
  };
  flush?: () => void;

  // A detector or a collision listener can call stop() before its result
  // has been applied. Nested forceUpdate() calls share the outermost pass.
  depth = 0;
  evaluate(callback: () => void) {
    const generation = this.generation;
    this.depth++;
    try {
      untracked(callback);
    } catch (error) {
      // A queued pass may fail before the drain callback runs. A normal
      // drop must never commit the previous target after that failure.
      if (generation === this.generation && actionState(this.manager).onIdle) {
        this.manager.actions.stop({canceled: true});
      }
      throw error;
    } finally {
      this.depth--;
    }
  }

  reset() {
    this.generation++;
    this.applied = undefined;
    this.position = undefined;
    this.transform = undefined;
  }
}

const states = new WeakMap<DragDropManager<any, any>, CollisionState>();

export function collisionState(manager: DragDropManager<any, any>) {
  let state = states.get(manager);
  if (!state) {
    state = new CollisionState(manager);
    states.set(manager, state);
  }
  return state;
}
