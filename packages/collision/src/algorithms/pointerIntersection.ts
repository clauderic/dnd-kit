import {
  CollisionType,
  type Collision,
  type CollisionDetector,
} from '@dnd-kit/abstract';
import {Point, type Shape} from '@dnd-kit/geometry';

import {createCollision} from './collision.ts';

/**
 * A high precision collision detection algorithm that detects
 * whether the pointer intersects with a given droppable element.
 *
 * Returns the distance between the pointer coordinates and the center of the
 * droppable element if the pointer is within the droppable element.
 *
 * Returns null if the pointer is outside of the droppable element.
 */
export const pointerIntersection: CollisionDetector = (input) =>
  detectPointerIntersection(input);

export function detectPointerIntersection(
  {dragOperation, droppable}: Parameters<CollisionDetector>[0],
  rankByArea?: (target: Shape) => boolean
): Collision | null {
  const point = dragOperation.position.current;
  const target = droppable.shape;
  if (!point || !target?.containsPoint(point)) {
    return null;
  }

  // The default detector ranks rectangles by area. Skip the center calculation
  // entirely when its distance would be discarded.
  const value = rankByArea?.(target)
    ? 1 / (1 + target.area)
    : 1 / Point.distance(target.center, point);
  return createCollision(
    droppable.id,
    value,
    CollisionType.PointerIntersection
  );
}
