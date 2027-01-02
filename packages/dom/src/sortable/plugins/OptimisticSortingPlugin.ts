import {Plugin, type UniqueIdentifier} from '@dnd-kit/abstract';
import type {DragDropManager, Droppable} from '@dnd-kit/dom';
import {move} from '@dnd-kit/helpers';
import {batch} from '@dnd-kit/state';

import {moveElement} from '../../utilities/element/moveElement.ts';
import {isPointerEvent} from '../../utilities/index.ts';
import {Sortable, SortableDroppable} from '../sortable.ts';
import {isSortable} from '../utilities.ts';
import {
  getSortableIndices,
  hasChanged,
  type SortableInstances,
} from './OptimisticSortingPlugin.helpers.ts';
import {createDragTasks} from '../../../../abstract/src/utilities/dragTasks.ts';

const defaultGroup = '__default__';

export class OptimisticSortingPlugin extends Plugin<DragDropManager> {
  constructor(manager: DragDropManager) {
    super(manager);

    const tasks = createDragTasks(manager, () => !this.disabled);
    let destroyed = false;

    const getSortableInstances = () => {
      const sortableInstances: SortableInstances = new Map();

      for (const droppable of manager.registry.droppables) {
        if (droppable instanceof SortableDroppable) {
          const {sortable} = droppable;
          const {group} = sortable;

          let instances = sortableInstances.get(group);

          if (!instances) {
            instances = new Set();
            sortableInstances.set(group, instances);
          }

          instances.add(sortable);
        }
      }

      return sortableInstances;
    };

    let crossListHover:
      | {targetId: UniqueIdentifier; below: boolean}
      | undefined;

    const unsubscribe = [
      manager.monitor.addEventListener('dragstart', () => {
        crossListHover = undefined;
      }),
      manager.monitor.addEventListener('collision', (event, manager) => {
        const hover = crossListHover;
        const {collisionObserver, dragOperation} = manager;
        const {target} = dragOperation;

        if (
          this.disabled ||
          !hover ||
          target?.id !== hover.targetId ||
          event.collisions[0]?.id !== hover.targetId
        ) {
          return;
        }

        // Wait for the collision listeners before dispatching dragover.
        queueMicrotask(() => {
          if (
            this.disabled ||
            event.defaultPrevented ||
            crossListHover !== hover ||
            dragOperation.target !== target ||
            collisionObserver.collisions !== event.collisions
          ) {
            return;
          }

          const {source, status, controller} = dragOperation;

          if (
            !status.dragging ||
            !controller ||
            controller.signal.aborted ||
            !isSortable(source) ||
            !isSortable(target) ||
            source.group !== target.sortable.group
          ) {
            return;
          }

          const below = isBelowTarget(dragOperation, target);

          if (below === undefined || below === hover.below) {
            return;
          }

          hover.below = below;

          const sourceIsBelow = source.index > target.sortable.index;

          if (below === sourceIsBelow) {
            return;
          }

          const group = getSortableInstances().get(source.group);

          if (!group) return;

          const ordered = sort(group);
          const sourcePosition = ordered.indexOf(source.sortable);
          const targetPosition = ordered.indexOf(target.sortable);

          if (
            sourcePosition === -1 ||
            targetPosition === -1 ||
            Math.abs(sourcePosition - targetPosition) !== 1
          ) {
            return;
          }

          let defaultPrevented = false;
          manager.monitor.dispatch('dragover', {
            operation: dragOperation.snapshot(),
            cancelable: true,
            get defaultPrevented() {
              return defaultPrevented;
            },
            preventDefault() {
              defaultPrevented = true;
            },
          });
        });
      }),
      manager.monitor.addEventListener('dragover', (event, manager) => {
        if (this.disabled) {
          return;
        }

        const {dragOperation} = manager;
        const {source, target} = dragOperation;

        if (!isSortable(source) || !isSortable(target)) {
          crossListHover = undefined;
          return;
        }

        if (source.sortable === target.sortable) {
          return;
        }

        const sameGroup = source.sortable.group === target.sortable.group;

        if (!sameGroup && isPointerEvent(dragOperation.activatorEvent)) {
          const below = isBelowTarget(dragOperation, target);
          crossListHover =
            below === undefined ? undefined : {targetId: target.id, below};
        } else if (crossListHover?.targetId !== target.id) {
          crossListHover = undefined;
        }

        const instances = getSortableInstances();
        const sortableIndices = getSortableIndices(instances);
        const sourceInstances = instances.get(source.sortable.group);
        const targetInstances = sameGroup
          ? sourceInstances
          : instances.get(target.sortable.group);

        if (!sourceInstances || !targetInstances) return;

        return tasks.run(async (task) => {
          const current = () =>
            task.current && dragOperation.target?.id === target.id;
          if (!current() || event.defaultPrevented) return;

          // Give controlled sorting its commit before attempting a fallback.
          if (!(await task.waitFor(manager.renderer.rendering))) return;
          if (!current() || event.defaultPrevented) return;

          const newInstances = getSortableInstances();

          if (hasChanged(sortableIndices, instances, newInstances)) {
            // At least one index or group was changed so we should abort optimistic updates
            return;
          }

          const sourceElement = source.sortable.element;
          const targetElement = target.sortable.element;

          if (!targetElement || !sourceElement) {
            return;
          }

          if (!sameGroup && target.id === source.sortable.group) {
            return;
          }

          const orderedSourceSortables = sort(sourceInstances);
          const orderedTargetSortables = sameGroup
            ? orderedSourceSortables
            : sort(targetInstances);
          const sourceGroup = source.sortable.group ?? defaultGroup;
          const targetGroup = target.sortable.group ?? defaultGroup;
          const state = {
            [sourceGroup]: orderedSourceSortables,
            [targetGroup]: orderedTargetSortables,
          };
          const newState = move(state, event);

          if (state === newState) return;

          const sourceIndex = newState[targetGroup].indexOf(source.sortable);
          const targetIndex = newState[targetGroup].indexOf(target.sortable);

          reorder(sourceElement, sourceIndex, targetElement, targetIndex);

          batch(() => {
            for (const [index, sortable] of newState[sourceGroup].entries()) {
              sortable.index = index;
            }

            if (!sameGroup) {
              for (const [index, sortable] of newState[targetGroup].entries()) {
                sortable.group = target.sortable.group;
                sortable.index = index;
              }
            }
          });

          if (!current()) return;
          await task.waitFor(manager.actions.setDropTarget(source.id));
        });
      }),
      manager.monitor.addEventListener('dragend', (event, manager) => {
        crossListHover = undefined;

        if (!event.canceled) {
          return;
        }

        const {dragOperation} = manager;
        const {source, controller} = dragOperation;

        if (!controller || !isSortable(source)) {
          return;
        }

        if (
          source.sortable.initialIndex === source.sortable.index &&
          source.sortable.initialGroup === source.sortable.group
        ) {
          return;
        }

        // Cancellation has already aborted the controller. A rollback may
        // finish for that controller only, never for a subsequent drag.
        const current = () =>
          !destroyed &&
          dragOperation.controller === controller &&
          dragOperation.source?.id === source.id &&
          dragOperation.canceled;

        queueMicrotask(async () => {
          if (!current()) return;
          const instances = getSortableInstances();
          const sortableIndices = getSortableIndices(instances);
          const initialGroupInstances = instances.get(
            source.sortable.initialGroup
          );

          if (!initialGroupInstances) return;

          // An extra promise reaction here can let an immediate drop reset
          // the controller before this rollback runs.
          try {
            await manager.renderer.rendering;
          } catch {
            return;
          }
          if (current()) {
            const newInstances = getSortableInstances();

            if (hasChanged(sortableIndices, instances, newInstances)) {
              // At least one index or group was changed so we should abort optimistic updates
              return;
            }

            const currentSortables = sort(initialGroupInstances);
            const initialSortables = sort(
              initialGroupInstances,
              sortByInitialIndex
            );
            const sourceElement = source.sortable.element;
            const initialPosition = initialSortables.indexOf(source.sortable);
            const target = currentSortables[initialPosition];
            const targetElement = target?.element;

            if (!target || !targetElement || !sourceElement) {
              return;
            }

            reorder(sourceElement, target.index, targetElement, source.index);

            batch(() => {
              for (const sortableInstances of instances.values()) {
                const entries = Array.from(sortableInstances).values();

                for (const sortable of entries) {
                  sortable.index = sortable.initialIndex;
                  sortable.group = sortable.initialGroup;
                }
              }
            });
          }
        });
      }),
    ];

    this.destroy = () => {
      destroyed = true;
      crossListHover = undefined;

      for (const unsubscribeListener of unsubscribe) {
        unsubscribeListener();
      }
      tasks.destroy();
    };
  }
}

function isBelowTarget(
  {shape, position}: DragDropManager['dragOperation'],
  target: Droppable
) {
  if (target.shape) {
    const center = shape?.current.center ?? position.current;
    return Math.round(center.y) > Math.round(target.shape.center.y);
  }
}

function reorder(
  sourceElement: Element,
  sourceIndex: number,
  targetElement: Element,
  targetIndex: number
) {
  const position = targetIndex < sourceIndex ? 'after' : 'before';

  moveElement(sourceElement, position, targetElement);
}

function sortByIndex(a: Sortable, b: Sortable) {
  return a.index - b.index;
}

function sortByInitialIndex(a: Sortable, b: Sortable) {
  return a.initialIndex - b.initialIndex;
}

function sort(instances: Set<Sortable>, sortFn = sortByIndex) {
  return Array.from(instances).sort(sortFn);
}
