import type {CollisionDetector} from '@dnd-kit/abstract';
import {Point} from '@dnd-kit/geometry';

import {createCollision} from './collision.ts';
import {defaultCollisionDetection} from './default.ts';

/**
 * Returns the distance between the droppable shape and the drag operation shape.
 */
export const closestCenter: CollisionDetector = (input) => {
  const {dragOperation, droppable} = input;
  const target = droppable.shape;

  if (!target) {
    return null;
  }

  const collision = defaultCollisionDetection(input);

  if (collision) {
    return collision;
  }

  const {shape, position} = dragOperation;
  const center = shape ? shape.current.center : position.current;
  return createCollision(
    droppable.id,
    1 / Point.distance(target.center, center)
  );
};
