import {getBoundingRectangle} from '../bounding-rectangle/getBoundingRectangle.ts';
import {getViewportBoundingRectangle} from '../bounding-rectangle/getViewportBoundingRectangle.ts';
import {getWindow} from '../execution-context/getWindow.ts';
import {getComputedStyles} from '../styles/getComputedStyles.ts';
import {isDocumentScrollingElement} from './documentScrollingElement.ts';

export interface ScrollPosition {
  rect: {
    width: number;
    height: number;
    top: number;
    left: number;
    bottom: number;
    right: number;
  };
  position: {
    current: {x: number; y: number};
    min: {x: number; y: number};
    max: {x: number; y: number};
  };
  isTop: boolean;
  isLeft: boolean;
  isBottom: boolean;
  isRight: boolean;
}

export function getScrollPosition(scrollableElement: Element): ScrollPosition {
  const isViewport = isDocumentScrollingElement(scrollableElement);
  const rect = isViewport
    ? getViewportBoundingRectangle(scrollableElement)
    : getBoundingRectangle(scrollableElement);

  return {rect, ...getScrollBounds(scrollableElement, isViewport)};
}

// Checking the remaining scroll range does not require a bounding rectangle.
export function getScrollBounds(
  element: Element,
  isViewport = isDocumentScrollingElement(element)
) {
  const view = isViewport ? getWindow(element) : null;
  const viewport = view?.visualViewport;
  const width = view
    ? (viewport?.width ?? view.innerWidth)
    : element.clientWidth;
  const height = view
    ? (viewport?.height ?? view.innerHeight)
    : element.clientHeight;
  const rangeX = element.scrollWidth - width;
  const styles = getComputedStyles(element, true);
  // Element flow adjustments do not apply to the viewport's formatting context.
  const hasNegativeScrollLeft = isViewport
    ? styles.direction === 'rtl'
    : isHorizontalScrollReversed(styles);
  const x = element.scrollLeft;
  const y = element.scrollTop;
  const minX = hasNegativeScrollLeft ? -rangeX : 0;
  const maxX = hasNegativeScrollLeft ? 0 : rangeX;
  const maxY = element.scrollHeight - height;

  return {
    position: {
      current: {x, y},
      min: {x: minX, y: 0},
      max: {x: maxX, y: maxY},
    },
    isTop: y <= 0,
    isLeft: x <= minX,
    isBottom: y >= maxY,
    isRight: x >= maxX,
  };
}

function isHorizontalScrollReversed(styles: CSSStyleDeclaration): boolean {
  const {direction, display, writingMode} = styles;
  const isVertical =
    writingMode === 'vertical-lr' ||
    writingMode === 'vertical-rl' ||
    writingMode === 'sideways-lr' ||
    writingMode === 'sideways-rl';
  const isReversed = isVertical
    ? writingMode === 'vertical-rl' || writingMode === 'sideways-rl'
    : direction === 'rtl';

  if (display !== 'flex' && display !== 'inline-flex') {
    return isReversed;
  }

  const {flexDirection, flexWrap} = styles;
  const isRow = flexDirection === 'row' || flexDirection === 'row-reverse';
  const isHorizontalMainAxis = isVertical ? !isRow : isRow;
  // Flex reversal changes the scroll origin on the main or cross axis.
  const isFlexReversed = isHorizontalMainAxis
    ? flexDirection === 'row-reverse' || flexDirection === 'column-reverse'
    : flexWrap === 'wrap-reverse';

  return isReversed !== isFlexReversed;
}
