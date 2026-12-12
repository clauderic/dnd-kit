import type {Coordinates} from '@dnd-kit/geometry';

import {getScrollPosition} from './getScrollPosition.ts';

export function canScroll(scrollableElement: Element, by?: Coordinates) {
  const {isTop, isBottom, isLeft, isRight, x, y, maxX, maxY} =
    getScrollPosition(scrollableElement);
  const delta = by ?? {x: 0, y: 0};
  const nextX = x + delta.x;
  const nextY = y + delta.y;

  const top = !isTop && nextY > 0;
  const bottom = !isBottom && nextY < maxY;
  const left = !isLeft && nextX > 0;
  const right = !isRight && nextX < maxX;

  return {
    top,
    bottom,
    left,
    right,
    x: left || right,
    y: top || bottom,
  };
}
