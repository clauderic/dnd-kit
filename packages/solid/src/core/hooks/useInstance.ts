import type {DragDropManager} from '@dnd-kit/dom';
import type {CleanupFunction} from '@dnd-kit/state';
import {onSettled, untrack} from 'solid-js';

import {useDragDropManager} from './useDragDropManager.ts';

export interface Instance<T extends DragDropManager = DragDropManager> {
  manager: T | undefined;
  register(): CleanupFunction | void;
}

export function useInstance<T extends Instance>(
  initializer: (manager: DragDropManager | undefined) => T
): T {
  const manager = useDragDropManager() ?? undefined;
  // The initializer snapshots the inputs. Each hook tracks subsequent changes
  // in its own effect, without recreating or re-registering the instance.
  const instance = untrack(() => initializer(manager));

  onSettled(() => {
    instance.manager = manager;
    return instance.register();
  });

  return instance;
}
