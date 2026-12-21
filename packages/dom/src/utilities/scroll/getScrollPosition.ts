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
  const rangeY = element.scrollHeight - height;
  const styles = getComputedStyles(element, true);
  // Element flow adjustments do not apply to the viewport's formatting context.
  const hasNegativeScrollLeft = isViewport
    ? styles.direction === 'rtl'
    : isHorizontalScrollReversed(styles);
  const hasNegativeScrollTop = !isViewport && isVerticalScrollReversed(styles);
  const x = element.scrollLeft;
  const y = element.scrollTop;
  const minX = hasNegativeScrollLeft ? -rangeX : 0;
  const maxX = hasNegativeScrollLeft ? 0 : rangeX;
  const minY = hasNegativeScrollTop ? -rangeY : 0;
  const maxY = hasNegativeScrollTop ? 0 : rangeY;

  return {
    position: {
      current: {x, y},
      min: {x: minX, y: minY},
      max: {x: maxX, y: maxY},
    },
    isTop: y <= minY,
    isLeft: x <= minX,
    isBottom: y >= maxY,
    isRight: x >= maxX,
  };
}

function isVerticalWritingMode(writingMode: string): boolean {
  return (
    writingMode === 'vertical-lr' ||
    writingMode === 'vertical-rl' ||
    writingMode === 'sideways-lr' ||
    writingMode === 'sideways-rl'
  );
}

function isHorizontalScrollReversed(styles: CSSStyleDeclaration): boolean {
  const {direction, display, writingMode} = styles;
  const isVertical = isVerticalWritingMode(writingMode);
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

// Whether the scroll origin is at the bottom, so that `scrollTop` goes from
// `-(scrollHeight - clientHeight)` to `0`, as in a `column-reverse` flex container.
function isVerticalScrollReversed(styles: CSSStyleDeclaration): boolean {
  const {direction, display, writingMode} = styles;
  const isVertical = isVerticalWritingMode(writingMode);
  // The vertical axis is the inline axis in vertical writing modes. It starts at
  // the bottom for `sideways-lr`, and for right-to-left text in the others.
  const isReversed =
    isVertical && (writingMode === 'sideways-lr') !== (direction === 'rtl');

  if (display !== 'flex' && display !== 'inline-flex') {
    return isReversed;
  }

  const {flexDirection, flexWrap} = styles;
  const isRow = flexDirection === 'row' || flexDirection === 'row-reverse';
  const isVerticalMainAxis = isVertical ? isRow : !isRow;
  const isFlexReversed = isVerticalMainAxis
    ? flexDirection === 'row-reverse' || flexDirection === 'column-reverse'
    : flexWrap === 'wrap-reverse';

  return isReversed !== isFlexReversed;
}
