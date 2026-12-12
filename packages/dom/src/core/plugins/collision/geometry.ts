import {
  CorePlugin,
  type Renderer,
  type UniqueIdentifier,
} from '@dnd-kit/abstract';
import {batch, untracked} from '@dnd-kit/state';

import type {DragDropManager} from '../../manager/index.ts';

/** One coherent measurement pass for changes that can move multiple targets. */
export function refreshCollisionGeometry(manager: DragDropManager) {
  untracked(() => {
    const {source, controller, status} = manager.dragOperation;
    if (!status.dragging || !source || controller?.signal.aborted) return;

    batch(() => {
      for (const entry of manager.registry.droppables) {
        if (
          !entry.disabled &&
          entry.accepts(source) &&
          entry.element?.isConnected
        ) {
          entry.refreshShape();
        }
      }
    });
  });
}

/** DOM rendering includes measurement before an action reports completion. */
export class CollisionGeometry
  extends CorePlugin<DragDropManager<any, any, any>>
  implements Renderer
{
  #destroyed = false;
  #pending?: {
    controller: AbortController;
    source: UniqueIdentifier;
    work: Promise<void>;
  };

  get rendering() {
    const {controller, source, status} = this.manager.dragOperation;
    const rendering = this.manager.renderer.rendering;
    if (!controller || !source || !status.dragging || this.#destroyed) {
      return rendering;
    }
    const sourceId = source.id;
    return rendering.then(() => this.#measure(controller, sourceId));
  }

  #measure(controller: AbortController, source: UniqueIdentifier) {
    const current = () => {
      const operation = this.manager.dragOperation;
      return (
        !this.#destroyed &&
        !controller.signal.aborted &&
        operation.controller === controller &&
        operation.source?.id === source &&
        operation.status.dragging &&
        !operation.canceled
      );
    };
    if (!current()) return;
    if (
      this.#pending?.controller === controller &&
      this.#pending.source === source
    )
      return this.#pending.work;

    const work = Promise.resolve().then(() => {
      // Share requests ready together, but a later request must see any layout
      // written after this measurement, even within the same microtask turn.
      if (this.#pending?.work === work) this.#pending = undefined;
      if (current()) refreshCollisionGeometry(this.manager);
    });
    this.#pending = {controller, source, work};
    return work;
  }

  public override destroy = () => {
    this.#destroyed = true;
    this.#pending = undefined;
  };
}
