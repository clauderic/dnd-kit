import {
  batch,
  computed,
  type ReadonlySignal,
  ValueHistory,
} from '@dnd-kit/state';

import {Point} from '../point';
import type {Coordinates} from '../types';

export class Position extends ValueHistory<Point> {
  constructor(initialValue: Coordinates) {
    const point = Point.from(initialValue);

    super(point, (a, b) => Point.equals(a, b));
  }

  #timestamp = 0;

  public velocity: Point = {x: 0, y: 0};

  public get delta() {
    return getDelta(this);
  }

  public get direction() {
    return getDirection(this);
  }

  public get current() {
    return super.current;
  }

  public set current(coordinates: Coordinates) {
    const {current} = this;
    const point = Point.from(coordinates);

    const delta = {
      x: point.x - current.x,
      y: point.y - current.y,
    };
    const timestamp = Date.now();
    const timeDelta = timestamp - this.#timestamp;
    const velocity = (delta: number) => Math.round((delta / timeDelta) * 100);

    batch(() => {
      this.#timestamp = timestamp;
      this.velocity = {
        x: velocity(delta.x),
        y: velocity(delta.y),
      };
      super.current = point;
    });
  }

  public reset(coordinates = this.defaultValue) {
    super.reset(Point.from(coordinates));
    this.velocity = {x: 0, y: 0};
  }
}

// ValueHistory can call a subclass's reset() before Position fields exist.
// Cache each computed value on first read, even during that initial reset.
function derive<T>(read: (position: Position) => T) {
  const values = new WeakMap<Position, ReadonlySignal<T>>();

  return (position: Position) => {
    let value = values.get(position);
    if (!value) {
      value = computed(() => read(position));
      values.set(position, value);
    }
    return value.value;
  };
}

const getDelta = derive(({current, initial}) => Point.delta(current, initial));

const getDirection = derive(({current, previous}) => {
  if (!previous) return null;

  const x = current.x - previous.x;
  const y = current.y - previous.y;
  if (!x && !y) return null;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
});
