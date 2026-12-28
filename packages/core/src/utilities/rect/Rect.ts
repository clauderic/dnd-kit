import type {Coordinates} from '../../types';
import type {ClientRect} from '../../types/rect';
import {getScrollableAncestors, getScrollOffsets} from '../scroll';
import {
  getScrollCoordinates,
  getScrollXCoordinate,
  getScrollYCoordinate,
} from '../scroll/getScrollCoordinates';

const properties = [
  ['x', ['left', 'right']],
  ['y', ['top', 'bottom']],
] as const;

let scrollCoordinatesCache: Map<Element, Coordinates> | null = null;

/**
 * Runs `callback` while caching the scroll coordinates of scrollable ancestors
 * read by `Rect` instances. Within the callback, each scrollable ancestor's
 * `scrollLeft` / `scrollTop` is read at most once, no matter how many `Rect`
 * properties are accessed. The callback must not scroll any element.
 */
export function withCachedScrollOffsets<T>(callback: () => T): T {
  if (scrollCoordinatesCache) {
    return callback();
  }

  scrollCoordinatesCache = new Map();

  try {
    return callback();
  } finally {
    scrollCoordinatesCache = null;
  }
}

function getCurrentScrollOffset(
  scrollableAncestors: Element[],
  axis: keyof Coordinates
): number {
  let offset = 0;

  for (const element of scrollableAncestors) {
    if (!scrollCoordinatesCache) {
      offset +=
        axis === 'x'
          ? getScrollXCoordinate(element)
          : getScrollYCoordinate(element);
      continue;
    }

    let coordinates = scrollCoordinatesCache.get(element);

    if (!coordinates) {
      coordinates = getScrollCoordinates(element);
      scrollCoordinatesCache.set(element, coordinates);
    }

    offset += coordinates[axis];
  }

  return offset;
}

export class Rect {
  constructor(rect: ClientRect, element: Element) {
    const scrollableAncestors = getScrollableAncestors(element);
    const scrollOffsets = getScrollOffsets(scrollableAncestors);

    this.rect = {...rect};
    this.width = rect.width;
    this.height = rect.height;

    for (const [axis, keys] of properties) {
      for (const key of keys) {
        Object.defineProperty(this, key, {
          get: () => {
            const currentOffsets = getCurrentScrollOffset(
              scrollableAncestors,
              axis
            );
            const scrollOffsetsDeltla = scrollOffsets[axis] - currentOffsets;

            return this.rect[key] + scrollOffsetsDeltla;
          },
          enumerable: true,
        });
      }
    }

    Object.defineProperty(this, 'rect', {enumerable: false});
  }

  private rect: ClientRect;

  public width: number;

  public height: number;

  // The below properties are set by the `Object.defineProperty` calls in the constructor
  // @ts-ignore
  public top: number;
  // @ts-ignore
  public bottom: number;
  // @ts-ignore
  public right: number;
  // @ts-ignore
  public left: number;
}
