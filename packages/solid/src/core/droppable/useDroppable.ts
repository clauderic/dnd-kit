import type {Data} from '@dnd-kit/abstract';
import type {DroppableInput} from '@dnd-kit/dom';
import {Droppable} from '@dnd-kit/dom';
import {createEffect, createSignal} from 'solid-js';

import {useDeepSignal} from '../../hooks/useDeepSignal.ts';
import {useInstance} from '../hooks/useInstance.ts';

export interface UseDroppableInput<T extends Data = Data>
  extends Omit<DroppableInput<T>, 'element'> {
  element?: Element;
}

export function useDroppable<T extends Data = Data>(
  input: UseDroppableInput<T>
) {
  const droppable = useInstance(
    (manager) =>
      new Droppable(
        {
          ...input,
          register: false,
          element: input.element,
        },
        manager
      )
  );
  const trackedDroppable = useDeepSignal(() => droppable);

  const [element, setElement] = createSignal(() => input.element);

  createEffect(
    () => ({
      element: element(),
      id: input.id,
      accept: input.accept,
      type: input.type,
      disabled: input.disabled,
      collisionPriority: input.collisionPriority,
      collisionDetector: input.collisionDetector,
      data: input.data,
    }),
    (next) => {
      droppable.element = next.element;

      droppable.id = next.id;
      droppable.accept = next.accept;
      droppable.type = next.type;
      droppable.disabled = next.disabled ?? false;
      droppable.collisionPriority = next.collisionPriority;
      if (next.collisionDetector) {
        droppable.collisionDetector = next.collisionDetector;
      }
      if (next.data) droppable.data = next.data;
    }
  );

  return {
    get droppable() {
      return droppable;
    },
    isDropTarget: () => trackedDroppable().isDropTarget,
    ref: setElement,
  };
}
