import {createEffect, onCleanup, onSettled, untrack} from 'solid-js';
import {
  DragDropManager,
  defaultPreset,
  resolveCustomizable,
} from '@dnd-kit/dom';

import {DragDropContext} from './context.ts';
import {useRenderer} from './renderer.ts';

import type {DragDropEventHandlers} from '@dnd-kit/abstract';
import type {DragDropManagerInput, Draggable, Droppable} from '@dnd-kit/dom';
import type {ParentProps} from 'solid-js';

export type Events = DragDropEventHandlers<
  Draggable,
  Droppable,
  DragDropManager
>;

export interface DragDropProviderProps
  extends DragDropManagerInput,
    ParentProps {
  manager?: DragDropManager;
  onBeforeDragStart?: Events['beforedragstart'];
  onCollision?: Events['collision'];
  onDragStart?: Events['dragstart'];
  onDragMove?: Events['dragmove'];
  onDragOver?: Events['dragover'];
  onDragEnd?: Events['dragend'];
}

export function DragDropProvider(props: DragDropProviderProps) {
  const {renderer, trackRendering} = useRenderer();

  // Context captures its value once. Keep the same manager for the lifetime of
  // this provider, and never spread props (which would render children twice).
  const provided = untrack(() => props.manager);
  const manager =
    provided ??
    untrack(
      () =>
        new DragDropManager({
          plugins: props.plugins,
          sensors: props.sensors,
          modifiers: props.modifiers,
          renderer,
        })
    );

  if (!provided) {
    onCleanup(() => manager.destroy());
  }

  createEffect(
    () => ({
      plugins: resolveCustomizable(props.plugins, defaultPreset.plugins),
      sensors: resolveCustomizable(props.sensors, defaultPreset.sensors),
      modifiers: resolveCustomizable(props.modifiers, defaultPreset.modifiers),
    }),
    ({plugins, sensors, modifiers}) => {
      manager.plugins = plugins;
      manager.sensors = sensors;
      manager.modifiers = modifiers;
    }
  );

  onSettled(() => {
    const {monitor, renderer: previousRenderer} = manager;
    manager.renderer = renderer;

    const disposers = [
      monitor.addEventListener('beforedragstart', (event, manager) => {
        const callback = props.onBeforeDragStart;
        if (callback) trackRendering(() => callback(event, manager));
      }),
      monitor.addEventListener('dragstart', (event, manager) => {
        props.onDragStart?.(event, manager);
      }),
      monitor.addEventListener('dragover', (event, manager) => {
        const callback = props.onDragOver;
        if (callback) trackRendering(() => callback(event, manager));
      }),
      monitor.addEventListener('dragmove', (event, manager) => {
        const callback = props.onDragMove;
        if (callback) trackRendering(() => callback(event, manager));
      }),
      monitor.addEventListener('dragend', (event, manager) => {
        const callback = props.onDragEnd;
        if (callback) trackRendering(() => callback(event, manager));
      }),
      monitor.addEventListener('collision', (event, manager) => {
        props.onCollision?.(event, manager);
      }),
    ];

    return () => {
      disposers.forEach((dispose) => dispose());
      if (manager.renderer === renderer) manager.renderer = previousRenderer;
    };
  });

  return <DragDropContext value={manager}>{props.children}</DragDropContext>;
}
