import {signal} from '@dnd-kit/state';
import {ScrollDirection as Direction} from '@dnd-kit/dom/utilities';

export class ScrollLock {
  private [Direction.Forward] = signal(true);
  private [Direction.Reverse] = signal(true);

  public isLocked(direction?: Direction): boolean {
    if (direction === Direction.Idle) return false;

    if (direction == null) {
      return this[Direction.Forward].value && this[Direction.Reverse].value;
    }

    return this[direction].value;
  }

  public unlock(direction: Direction) {
    if (direction !== Direction.Idle) this[direction].value = false;
  }
}
