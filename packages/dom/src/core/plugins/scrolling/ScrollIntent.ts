import {batch} from '@dnd-kit/state';
import {Plugin} from '@dnd-kit/abstract';
import {Axes, type Coordinates} from '@dnd-kit/geometry';

import type {DragDropManager} from '../../manager/index.ts';

import {ScrollLock} from './ScrollLock.ts';

class ScrollIntent {
  public x = new ScrollLock();
  public y = new ScrollLock();

  public isLocked(): boolean {
    return this.x.isLocked() && this.y.isLocked();
  }
}

export class ScrollIntentTracker extends Plugin<DragDropManager> {
  public current = new ScrollIntent();

  constructor(manager: DragDropManager) {
    super(manager);

    let previousDelta: Coordinates | null = null;

    this.registerEffect(() => {
      const {status, position} = manager.dragOperation;

      if (!status.initialized) {
        previousDelta = null;
        this.current = new ScrollIntent();
        return;
      }

      const {delta} = position;
      const previous = previousDelta;

      if (previous) {
        batch(() => {
          for (const axis of Axes) {
            const direction = Math.sign(delta[axis] - previous[axis]);
            if (direction) this.current[axis].unlock(direction);
          }
        });
      }

      previousDelta = delta;
    });
  }
}
