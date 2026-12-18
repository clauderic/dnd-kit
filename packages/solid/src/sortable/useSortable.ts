import {type Data} from '@dnd-kit/abstract';
import type {SortableInput} from '@dnd-kit/dom/sortable';
import {
  resolveSortablePlugins,
  resolveSortableTransition,
  Sortable,
} from '@dnd-kit/dom/sortable';
import {batch} from '@dnd-kit/state';
import {createEffect, createSignal} from 'solid-js';

import {useDeepSignal} from '@dnd-kit/solid/hooks';
import {useInstance} from '@dnd-kit/solid';

export interface UseSortableInput<T extends Data = Data>
  extends Omit<SortableInput<T>, 'handle' | 'element' | 'source' | 'target'> {
  handle?: Element;
  element?: Element;
  source?: Element;
  target?: Element;
}

export function useSortable<T extends Data = Data>(input: UseSortableInput<T>) {
  const sortable = useInstance((manager) => {
    return new Sortable(
      {
        ...input,
        register: false,
        transition: resolveSortableTransition(input.transition),
        element: input.element,
        handle: input.handle,
        target: input.target,
      },
      manager
    );
  });
  const trackedSortable = useDeepSignal(() => sortable);

  const [element, setElement] = createSignal(() => input.element);
  const [handle, setHandle] = createSignal(() => input.handle);
  const [source, setSource] = createSignal(() => input.source);
  const [target, setTarget] = createSignal(() => input.target);

  // Read nested getters and plugin callbacks here. Solid does not track
  // reads made by the sortable setters in the effect's apply phase.
  createEffect(
    () => ({
      element: element(),
      handle: handle(),
      source: source(),
      target: target(),
      id: input.id,
      disabled: readDisabled(input.disabled),
      alignment: input.alignment,
      plugins: resolveSortablePlugins(input.plugins),
      modifiers: input.modifiers,
      sensors: input.sensors,
      accept: input.accept,
      type: input.type,
      collisionPriority: input.collisionPriority,
      transition: resolveSortableTransition(input.transition),
      collisionDetector: input.collisionDetector,
      data: input.data,
    }),
    (next) => {
      sortable.element = next.element;
      sortable.handle = next.handle;
      sortable.source = next.source ?? next.element;
      sortable.target = next.target ?? next.element;

      sortable.id = next.id;
      sortable.disabled = next.disabled ?? false;
      sortable.alignment = next.alignment;
      sortable.plugins = next.plugins;
      sortable.modifiers = next.modifiers;
      sortable.sensors = next.sensors;
      sortable.accept = next.accept;
      sortable.type = next.type;
      sortable.collisionPriority = next.collisionPriority;
      sortable.transition = next.transition;
      sortable.collisionDetector = next.collisionDetector;
      if (next.data) sortable.data = next.data;
    }
  );

  // Batch group + index updates
  createEffect(
    () => ({group: input.group, index: input.index}),
    ({group, index}) => {
      batch(() => {
        sortable.group = group;
        sortable.index = index;
      });
    }
  );

  // Refresh shape when index changes while idle
  createEffect(
    () => input.index,
    () => {
      if (
        sortable.manager?.dragOperation.status.idle &&
        sortable.transition?.idle
      ) {
        sortable.refreshShape();
      }
    }
  );

  return {
    get sortable() {
      return sortable;
    },
    isDragging: () => trackedSortable().isDragging,
    isDropping: () => trackedSortable().isDropping,
    isDragSource: () => trackedSortable().isDragSource,
    isDropTarget: () => trackedSortable().isDropTarget,
    ref: setElement,
    handleRef: setHandle,
    sourceRef: setSource,
    targetRef: setTarget,
  };
}

function readDisabled(disabled: UseSortableInput['disabled']) {
  if (disabled == null || typeof disabled === 'boolean') return disabled;

  return {
    draggable: disabled.draggable,
    droppable: disabled.droppable,
  };
}
