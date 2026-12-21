import {describe, expect, it} from 'bun:test';

import {
  inverseTransform,
  parseTransform,
} from '../src/utilities/transform/index.ts';

describe('parseTransform', () => {
  it('scales the translation of the transform matrix by the scale property', () => {
    // CSS applies `translate`, then `scale`, then `transform`, so the matrix
    // translation is scaled while the `translate` property is not.
    expect(
      parseTransform({
        transform: 'matrix(1, 0, 0, 1, 40, 10)',
        scale: '2 3',
        translate: '5px 7px',
      })
    ).toEqual({x: 85, y: 37, z: 0, scaleX: 2, scaleY: 3});
  });

  it('lets inverseTransform recover the untransformed rectangle', () => {
    // A 100x50 box at (100, 20) with `scale: 2`, `transform: translateX(40px)`
    // and the default transform origin renders at (130, -5), 200 wide, 100 tall.
    const parsed = parseTransform({
      transform: 'matrix(1, 0, 0, 1, 40, 0)',
      scale: '2',
      translate: 'none',
    });

    expect(parsed).not.toBeNull();
    expect(
      inverseTransform(
        {top: -5, left: 130, width: 200, height: 100, right: 330, bottom: 95},
        parsed!,
        '50px 25px'
      )
    ).toEqual({
      top: 20,
      left: 100,
      width: 100,
      height: 50,
      right: 200,
      bottom: 70,
    });
  });
});
