import {getWindow} from '../execution-context/getWindow.ts';
import {isDocumentScrollingElement} from './documentScrollingElement.ts';

export function getScrollPosition(element: Element) {
  const isViewport = isDocumentScrollingElement(element);
  const view = isViewport ? getWindow(element) : null;
  const viewport = view?.visualViewport;
  const width = view
    ? (viewport?.width ?? view.innerWidth)
    : element.clientWidth;
  const height = view
    ? (viewport?.height ?? view.innerHeight)
    : element.clientHeight;
  const x = element.scrollLeft;
  const y = element.scrollTop;
  const maxX = element.scrollWidth - width;
  const maxY = element.scrollHeight - height;

  return {
    isViewport,
    x,
    y,
    maxX,
    maxY,
    isTop: y <= 0,
    isLeft: x <= 0,
    isBottom: y >= maxY,
    isRight: x >= maxX,
  };
}
