import type {Axis, Coordinates} from '@dnd-kit/geometry';

import {getScrollPosition} from './getScrollPosition.ts';
import {getBoundingRectangle} from '../bounding-rectangle/getBoundingRectangle.ts';
import {getViewportBoundingRectangle} from '../bounding-rectangle/getViewportBoundingRectangle.ts';
import {getFrameTransform} from '../frame/getFrameTransform.ts';
import {getComputedStyles} from '../styles/getComputedStyles.ts';
import {parseTransform} from '../transform/parseTransform.ts';

export enum ScrollDirection {
  Idle = 0,
  Forward = 1,
  Reverse = -1,
}

const defaultThreshold: Record<Axis, number> = {
  x: 0.2,
  y: 0.2,
};

const defaultTolerance: Record<Axis, number> = {
  x: 10,
  y: 10,
};

interface ScrollIntent {
  x: ScrollDirection;
  y: ScrollDirection;
}

export function detectScrollIntent(
  scrollableElement: Element,
  coordinates: Coordinates,
  intent?: ScrollIntent,
  acceleration = 25,
  thresholdPercentage = defaultThreshold,
  tolerance = defaultTolerance
) {
  const {x, y} = coordinates;
  const {isViewport, isTop, isBottom, isLeft, isRight} =
    getScrollPosition(scrollableElement);
  const rect = isViewport
    ? getViewportBoundingRectangle(scrollableElement)
    : getBoundingRectangle(scrollableElement);
  const frame = getFrameTransform(scrollableElement);
  const transform = parseTransform(getComputedStyles(scrollableElement, true));
  const invertedX = (transform?.scaleX ?? 1) < 0;
  const invertedY = (transform?.scaleY ?? 1) < 0;

  const left = rect.left * frame.scaleX + frame.x;
  const top = rect.top * frame.scaleY + frame.y;
  const width = rect.width * frame.scaleX;
  const height = rect.height * frame.scaleY;
  const right = left + width;
  const bottom = top + height;
  const thresholdX = width * thresholdPercentage.x;
  const thresholdY = height * thresholdPercentage.y;
  const direction: Record<Axis, ScrollDirection> = {
    x: ScrollDirection.Idle,
    y: ScrollDirection.Idle,
  };
  const speed = {x: 0, y: 0};

  // When the thresholds overlap, prefer the top and right edges.
  if (thresholdY > 0 && x >= left - tolerance.x && x <= right + tolerance.x) {
    if (
      (!isTop || (invertedY && !isBottom)) &&
      y <= top + thresholdY &&
      intent?.y !== ScrollDirection.Forward
    ) {
      direction.y = invertedY
        ? ScrollDirection.Forward
        : ScrollDirection.Reverse;
      speed.y = acceleration * Math.abs((top + thresholdY - y) / thresholdY);
    } else if (
      (!isBottom || (invertedY && !isTop)) &&
      y >= bottom - thresholdY &&
      intent?.y !== ScrollDirection.Reverse
    ) {
      direction.y = invertedY
        ? ScrollDirection.Reverse
        : ScrollDirection.Forward;
      speed.y = acceleration * Math.abs((bottom - thresholdY - y) / thresholdY);
    }
  }

  if (thresholdX > 0 && y >= top - tolerance.y && y <= bottom + tolerance.y) {
    if (
      (!isRight || (invertedX && !isLeft)) &&
      x >= right - thresholdX &&
      intent?.x !== ScrollDirection.Reverse
    ) {
      direction.x = invertedX
        ? ScrollDirection.Reverse
        : ScrollDirection.Forward;
      speed.x = acceleration * Math.abs((right - thresholdX - x) / thresholdX);
    } else if (
      (!isLeft || (invertedX && !isRight)) &&
      x <= left + thresholdX &&
      intent?.x !== ScrollDirection.Forward
    ) {
      direction.x = invertedX
        ? ScrollDirection.Forward
        : ScrollDirection.Reverse;
      speed.x = acceleration * Math.abs((left + thresholdX - x) / thresholdX);
    }
  }

  return {direction, speed};
}
