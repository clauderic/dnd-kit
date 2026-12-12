import {Point} from '../point';
import type {Align, Alignment, BoundingRectangle} from '../types';

import type {Shape} from './Shape';

export class Rectangle implements Shape {
  constructor(
    public left: number,
    public top: number,
    public width: number,
    public height: number
  ) {}

  public scale = {
    x: 1,
    y: 1,
  };

  public get inverseScale() {
    return {
      x: 1 / this.scale.x,
      y: 1 / this.scale.y,
    };
  }

  public translate(x: number, y: number): Rectangle {
    const {top, left, width, height, scale} = this;
    const newShape = new Rectangle(left + x, top + y, width, height);
    newShape.scale = {...scale};

    return newShape;
  }

  public get boundingRectangle(): BoundingRectangle {
    const {width, height, left, top, right, bottom} = this;

    return {width, height, left, top, right, bottom};
  }

  public get center(): Point {
    return new Point(
      (this.left + this.right) / 2,
      (this.top + this.bottom) / 2
    );
  }

  public get area(): number {
    return this.width * this.height;
  }

  public equals(shape: Shape): boolean {
    if (!(shape instanceof Rectangle)) {
      return false;
    }

    return (
      this.left === shape.left &&
      this.top === shape.top &&
      this.width === shape.width &&
      this.height === shape.height
    );
  }

  public containsPoint(point: Point): boolean {
    return (
      this.top <= point.y &&
      point.y <= this.bottom &&
      this.left <= point.x &&
      point.x <= this.right
    );
  }

  public intersectionArea(shape: Shape): number {
    if (shape instanceof Rectangle) {
      return rectangleRectangleIntersection(this, shape);
    }

    return 0;
  }

  public intersectionRatio(shape: Shape): number {
    const {area} = this;
    const intersectionArea = this.intersectionArea(shape);
    return intersectionArea / (shape.area + area - intersectionArea);
  }

  public get bottom(): number {
    return this.top + this.height;
  }

  public get right(): number {
    return this.left + this.width;
  }

  public get aspectRatio(): number {
    return this.width / this.height;
  }

  public get corners() {
    return [
      {x: this.left, y: this.top},
      {x: this.right, y: this.top},
      {x: this.left, y: this.bottom},
      {x: this.right, y: this.bottom},
    ];
  }

  static from({top, left, width, height}: BoundingRectangle) {
    return new Rectangle(left, top, width, height);
  }

  static delta(
    a: BoundingRectangle,
    b: BoundingRectangle,
    alignment: Alignment = {x: 'center', y: 'center'}
  ): Point {
    const {x, y} = alignment;
    return new Point(
      coordinate(a.left, a.width, x) - coordinate(b.left, b.width, x),
      coordinate(a.top, a.height, y) - coordinate(b.top, b.height, y)
    );
  }

  static intersectionRatio(a: BoundingRectangle, b: BoundingRectangle): number {
    return Rectangle.from(a).intersectionRatio(Rectangle.from(b));
  }
}

function coordinate(start: number, size: number, align: Align): number {
  if (align === 'start') return start;
  return start + (align === 'end' ? size : size / 2);
}

function rectangleRectangleIntersection(
  a: BoundingRectangle,
  b: BoundingRectangle
): number {
  const left = Math.max(b.left, a.left);
  const right = Math.min(b.left + b.width, a.left + a.width);
  if (!(left < right)) return 0;

  const top = Math.max(b.top, a.top);
  const bottom = Math.min(b.top + b.height, a.top + a.height);
  return top < bottom ? (right - left) * (bottom - top) : 0;
}
