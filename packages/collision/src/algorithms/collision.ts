import {
  CollisionPriority,
  CollisionType,
  type Collision,
  type UniqueIdentifier,
} from '@dnd-kit/abstract';

/** Pointer hits take precedence over the other built-in collision scores. */
export function createCollision(
  id: UniqueIdentifier,
  value: number,
  type = CollisionType.Collision
): Collision {
  return {
    id,
    value,
    type,
    priority:
      type === CollisionType.PointerIntersection
        ? CollisionPriority.High
        : CollisionPriority.Normal,
  };
}
