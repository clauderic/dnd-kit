/** @jest-environment jsdom */

import {Rect, withCachedScrollOffsets} from '../src/utilities/rect';

describe('Rect', () => {
  let container: HTMLDivElement;
  let element: HTMLDivElement;
  let scrollTop: number;
  let scrollLeft: number;
  let scrollTopReads: number;
  let scrollLeftReads: number;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.overflow = 'auto';
    element = document.createElement('div');
    container.appendChild(element);
    document.body.appendChild(container);

    scrollTop = 0;
    scrollLeft = 0;
    scrollTopReads = 0;
    scrollLeftReads = 0;

    Object.defineProperty(container, 'scrollTop', {
      configurable: true,
      get: () => {
        scrollTopReads++;
        return scrollTop;
      },
    });
    Object.defineProperty(container, 'scrollLeft', {
      configurable: true,
      get: () => {
        scrollLeftReads++;
        return scrollLeft;
      },
    });
  });

  afterEach(() => {
    container.remove();
  });

  function createRect() {
    const rect = new Rect(
      {top: 100, bottom: 150, left: 20, right: 70, width: 50, height: 50},
      element
    );
    scrollTopReads = 0;
    scrollLeftReads = 0;

    return rect;
  }

  function readEdges(rect: Rect) {
    return [rect.top, rect.bottom, rect.left, rect.right];
  }

  it('adjusts its edges for scroll offset changes', () => {
    const rect = createRect();

    scrollTop = 30;
    scrollLeft = 10;

    expect(readEdges(rect)).toEqual([70, 120, 10, 60]);
    expect(withCachedScrollOffsets(() => readEdges(rect))).toEqual([
      70, 120, 10, 60,
    ]);
  });

  it('reads scroll offsets once per scrollable ancestor within withCachedScrollOffsets', () => {
    const rects = [createRect(), createRect(), createRect()];

    scrollTop = 30;
    scrollLeft = 10;

    const values = withCachedScrollOffsets(() =>
      rects.map((rect) => [...readEdges(rect), ...readEdges(rect)])
    );

    expect(values).toEqual(rects.map(() => [70, 120, 10, 60, 70, 120, 10, 60]));
    expect(scrollTopReads).toBe(1);
    expect(scrollLeftReads).toBe(1);
  });

  it('reads live scroll offsets outside of withCachedScrollOffsets', () => {
    const rect = createRect();

    withCachedScrollOffsets(() => readEdges(rect));

    scrollTop = 30;

    expect(rect.top).toBe(70);
    expect(scrollTopReads).toBe(2);
  });
});
