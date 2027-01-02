import type {Coordinates} from '@dnd-kit/geometry';

import {getScrollBounds, type ScrollPosition} from './getScrollPosition.ts';

export function canScroll(
  scrollableElement: Element,
  by?: Coordinates,
  scrollPosition?: ScrollPosition
) {
  const {isTop, isBottom, isLeft, isRight, position} =
    scrollPosition ?? getScrollBounds(scrollableElement);
  const nextX = position.current.x + (by?.x ?? 0);
  const nextY = position.current.y + (by?.y ?? 0);

  const top = !isTop && nextY > position.min.y;
  const bottom = !isBottom && nextY < position.max.y;
  const left = !isLeft && nextX > position.min.x;
  const right = !isRight && nextX < position.max.x;

  return {
    top,
    bottom,
    left,
    right,
    x: left || right,
    y: top || bottom,
  };
}
