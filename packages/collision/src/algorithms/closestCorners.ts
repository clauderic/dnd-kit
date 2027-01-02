import type {CollisionDetector} from '@dnd-kit/abstract';

import {createCollision} from './collision.ts';

/**
 * Returns the distance between the corners of the droppable shape and the drag operation shape.
 */
export const closestCorners: CollisionDetector = ({
  dragOperation,
  droppable,
}) => {
  const target = droppable.shape;

  if (!target) {
    return null;
  }

  // Compare corresponding corners without allocating rectangles or point arrays.
  // When the drag has no shape all four source corners are the pointer.
  const {shape, position} = dragOperation;
  const source = shape?.current.boundingRectangle;
  const {left, top, width, height} = target.boundingRectangle;
  const x = source ? source.left : position.current.x;
  const y = source ? source.top : position.current.y;
  const dxLeft = left - x;
  const dyTop = top - y;
  const dxRight = left + width - (source ? x + source.width : x);
  const dyBottom = top + height - (source ? y + source.height : y);
  const distance =
    Math.hypot(dxLeft, dyTop) +
    Math.hypot(dxRight, dyTop) +
    Math.hypot(dxLeft, dyBottom) +
    Math.hypot(dxRight, dyBottom);

  return createCollision(droppable.id, 1 / (distance / 4));
};
