import type {CollisionDetector} from '@dnd-kit/abstract';
import {Rectangle} from '@dnd-kit/geometry';

import {detectPointerIntersection} from './pointerIntersection.ts';
import {detectShapeIntersection, isRectangle} from './shapeIntersection.ts';

/**
 * Prefers the smallest rectangular target containing the pointer, falling back
 * to nearby intersecting shapes. A nested target remains more specific than its
 * parent when either resizes; their centers need not remain in the same place.
 * Explicit pointerIntersection detectors retain their center-distance ranking.
 * The rectangular fallback translates the initial drag footprint by the resolved
 * transform. Resizing visual feedback to fit a destination does not change which
 * other destinations it intersects. Explicit shapeIntersection detectors still
 * use the live drag shape.
 */
export const defaultCollisionDetection: CollisionDetector = (args) => {
  const intersection = detectPointerIntersection(args, isRectangle);
  if (intersection) return intersection;

  const {shape, transform} = args.dragOperation;
  let query = shape?.current;
  if (shape && isRectangle(shape.initial)) {
    // Built-in intersection tests only need the translated bounds. Avoid
    // cloning scale metadata for every candidate, but respect custom transforms.
    const {initial} = shape;
    const {x, y} = transform;
    query =
      initial.translate === Rectangle.prototype.translate
        ? new Rectangle(
            initial.left + x,
            initial.top + y,
            initial.width,
            initial.height
          )
        : initial.translate(x, y);
  }

  return detectShapeIntersection(args, query);
};
