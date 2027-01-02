import type {CollisionDetector} from '@dnd-kit/abstract';
import {Point} from '@dnd-kit/geometry';

import {createCollision} from './collision.ts';

/**
 * Returns the distance between the droppable shape and the drag operation coordinates.
 */
export const pointerDistance: CollisionDetector = ({
  dragOperation,
  droppable,
}) => {
  const target = droppable.shape;

  if (!target) {
    return null;
  }

  const distance = Point.distance(
    target.center,
    dragOperation.position.current
  );
  return createCollision(droppable.id, 1 / distance);
};
