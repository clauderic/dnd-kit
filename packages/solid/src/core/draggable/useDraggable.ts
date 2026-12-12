import type {Data} from '@dnd-kit/abstract';
import type {DraggableInput} from '@dnd-kit/dom';
import {Draggable} from '@dnd-kit/dom';
import {createEffect, createSignal} from 'solid-js';

import {useDeepSignal} from '../../hooks/useDeepSignal.ts';
import {useInstance} from '../hooks/useInstance.ts';

export interface UseDraggableInput<T extends Data = Data>
  extends Omit<DraggableInput<T>, 'handle' | 'element'> {
  handle?: Element;
  element?: Element;
}

export function useDraggable<T extends Data = Data>(
  input: UseDraggableInput<T>
) {
  const draggable = useInstance(
    (manager) =>
      new Draggable(
        {
          ...input,
          register: false,
          element: input.element,
          handle: input.handle,
        },
        manager
      )
  );
  const trackedDraggable = useDeepSignal(() => draggable);

  const [element, setElement] = createSignal(() => input.element);
  const [handle, setHandle] = createSignal(() => input.handle);

  createEffect(
    () => ({
      element: element(),
      handle: handle(),
      id: input.id,
      type: input.type,
      disabled: input.disabled,
      alignment: input.alignment,
      plugins: input.plugins,
      modifiers: input.modifiers,
      sensors: input.sensors,
      data: input.data,
    }),
    (next) => {
      draggable.element = next.element;
      draggable.handle = next.handle;

      draggable.id = next.id;
      draggable.type = next.type;
      draggable.disabled = next.disabled ?? false;
      draggable.alignment = next.alignment;
      draggable.plugins = next.plugins;
      draggable.modifiers = next.modifiers;
      draggable.sensors = next.sensors;
      if (next.data) draggable.data = next.data;
    }
  );

  return {
    get draggable() {
      return draggable;
    },
    isDragging: () => trackedDraggable().isDragging,
    isDropping: () => trackedDraggable().isDropping,
    isDragSource: () => trackedDraggable().isDragSource,
    ref: setElement,
    handleRef: setHandle,
  };
}
