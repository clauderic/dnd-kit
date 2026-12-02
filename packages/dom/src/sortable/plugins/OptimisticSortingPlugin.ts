import {Plugin} from '@dnd-kit/abstract';
import type {DragDropManager} from '@dnd-kit/dom';
import {move} from '@dnd-kit/helpers';
import {batch} from '@dnd-kit/state';

import {Sortable, SortableDroppable} from '../sortable.ts';
import {isSortable} from '../utilities.ts';
import {
  getSortableIndices,
  hasChanged,
  type SortableInstances,
} from './OptimisticSortingPlugin.helpers.ts';

const defaultGroup = '__default__';

export class OptimisticSortingPlugin extends Plugin<DragDropManager> {
  constructor(manager: DragDropManager) {
    super(manager);

    let preview: SortingPreview | undefined;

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

    const unsubscribe = [
      manager.monitor.addEventListener('dragover', (event, manager) => {
        if (this.disabled) {
          return;
        }

        const {dragOperation} = manager;
        const {source, target, controller} = dragOperation;

        if (!isSortable(source) || !isSortable(target)) {
          return;
        }

        if (source.sortable === target.sortable) {
          return;
        }

        const instances = getSortableInstances();
        const sortableIndices = getSortableIndices(instances);
        const sameGroup = source.sortable.group === target.sortable.group;
        const sourceInstances = instances.get(source.sortable.group);
        const targetInstances = sameGroup
          ? sourceInstances
          : instances.get(target.sortable.group);

        if (!sourceInstances || !targetInstances) return;

        queueMicrotask(() => {
          if (event.defaultPrevented) return;

          // Wait for the renderer to handle the event before attempting to optimistically update
          manager.renderer.rendering.then(() => {
            if (controller?.signal.aborted) return;

            const newInstances = getSortableInstances();

            if (hasChanged(sortableIndices, instances, newInstances)) {
              // The renderer has taken ownership of the order.
              preview = undefined;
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

            const currentPreview = preview?.isCurrent(manager)
              ? preview
              : new SortingPreview(source.sortable, sourceElement);
            preview = currentPreview;

            manager.collisionObserver.disable();

            reorder(sourceElement, sourceIndex, targetElement, targetIndex);

            batch(() => {
              for (const [index, sortable] of newState[sourceGroup].entries()) {
                currentPreview.setPosition(sortable, sortable.group, index);
              }

              if (!sameGroup) {
                for (const [index, sortable] of newState[
                  targetGroup
                ].entries()) {
                  currentPreview.setPosition(
                    sortable,
                    target.sortable.group,
                    index
                  );
                }
              }
            });

            manager.actions
              .setDropTarget(source.id)
              .then(() => manager.collisionObserver.enable());
          });
        });
      }),
      manager.monitor.addEventListener('dragend', (event, manager) => {
        const pending = preview;
        preview = undefined;

        if (!pending || (!event.canceled && event.operation.target)) return;

        queueMicrotask(() => {
          manager.renderer.rendering.then(() => {
            if (pending.isCurrent(manager)) {
              pending.restore();
            }
          });
        });
      }),
    ];

    this.destroy = () => {
      for (const unsubscribeListener of unsubscribe) {
        unsubscribeListener();
      }
    };
  }
}

function reorder(
  sourceElement: Element,
  sourceIndex: number,
  targetElement: Element,
  targetIndex: number
) {
  const position = targetIndex < sourceIndex ? 'afterend' : 'beforebegin';

  targetElement.insertAdjacentElement(position, sourceElement);
}

function sort(instances: Set<Sortable>) {
  return Array.from(instances).sort((a, b) => a.index - b.index);
}

type Position = {group: Sortable['group']; index: number};

class SortingPreview {
  private parent: ParentNode | null;
  private nextSibling: ChildNode | null;
  private positions = new Map<
    Sortable,
    {initial: Position; current: Position}
  >();

  constructor(
    private source: Sortable,
    element: Element
  ) {
    this.parent = element.parentNode;
    this.nextSibling = element.nextSibling;
  }

  setPosition(sortable: Sortable, group: Sortable['group'], index: number) {
    if (sortable.group === group && sortable.index === index) return;

    const initial = this.positions.get(sortable)?.initial ?? {
      group: sortable.group,
      index: sortable.index,
    };
    this.positions.set(sortable, {initial, current: {group, index}});
    sortable.group = group;
    sortable.index = index;
  }

  isCurrent(manager: DragDropManager) {
    if (
      manager.registry.draggables.get(this.source.id) !== this.source.draggable
    ) {
      return false;
    }

    for (const [sortable, {current}] of this.positions) {
      if (
        sortable.group !== current.group ||
        sortable.index !== current.index
      ) {
        return false;
      }
    }
    return true;
  }

  restore() {
    const element = this.source.element;
    if (!element || !this.parent) return;

    this.parent.insertBefore(
      element,
      this.nextSibling?.parentNode === this.parent ? this.nextSibling : null
    );

    batch(() => {
      for (const [sortable, {initial}] of this.positions) {
        sortable.group = initial.group;
        sortable.index = initial.index;
      }
    });
  }
}
