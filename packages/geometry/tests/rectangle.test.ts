import {expect, it} from 'bun:test';

import {Point, Rectangle} from '../src/index';

it('measures signed offsets on each aligned axis using each rectangle’s size', () => {
  const a = new Rectangle(-0.5, 2, 20, 7);
  const b = new Rectangle(8, 5, 4, 10);
  const x = {start: -8.5, center: -0.5, end: 7.5};
  const y = {start: -3, center: -4.5, end: -6};
  const alignments = ['start', 'center', 'end'] as const;
  for (const horizontal of alignments) {
    for (const vertical of alignments) {
      const delta = Rectangle.delta(a, b, {x: horizontal, y: vertical});
      expect(delta).toBeInstanceOf(Point);
      expect(delta).toEqual(new Point(x[horizontal], y[vertical]));
    }
  }
  expect(Rectangle.delta(a, b)).toEqual(Point.delta(a.center, b.center));
});

it('includes the boundary for points and requires positive area for rectangles', () => {
  const a = new Rectangle(-4, 10, 12, 6);
  const b = new Rectangle(6, 14, 4, 6);
  for (const point of a.corners) expect(a.containsPoint(point)).toBe(true);
  expect(a.containsPoint({x: 8.01, y: 16})).toBe(false);
  expect(a.intersectionArea(b)).toBe(4);
  expect(a.intersectionRatio(b)).toBe(4 / (72 + 24 - 4));
  expect(a.intersectionArea(b.translate(2, 0))).toBe(0);
  expect(a.intersectionArea(b.translate(0, 2))).toBe(0);
  expect(a.intersectionArea(b.translate(3, 3))).toBe(0);
  expect(a.intersectionArea(new Rectangle(0, 10, 0, 1))).toBe(0);
});
