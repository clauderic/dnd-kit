import type {CollisionDetector} from '@dnd-kit/abstract';
import {Point} from '@dnd-kit/geometry';

import {createCollision} from './collision.ts';
import {defaultCollisionDetection} from './default.ts';

export const directionBiased: CollisionDetector = (input) => {
  const {dragOperation, droppable} = input;
  const target = droppable.shape;
  const {position, shape} = dragOperation;

  if (!target || !shape) {
    return null;
  }

  const {direction} = position;
  if (direction === null) {
    return defaultCollisionDetection(input);
  }

  const {center} = shape.current;
  const rect = target.boundingRectangle;

  if (
    (direction === 'down' && rect.bottom >= center.y) ||
    (direction === 'up' && rect.top <= center.y) ||
    (direction === 'left' && rect.left <= center.x) ||
    (direction === 'right' && rect.right >= center.x)
  ) {
    const distance = Point.distance(target.center, center);
    return createCollision(droppable.id, distance === 0 ? 1 : 1 / distance);
  }

  return null;
};
