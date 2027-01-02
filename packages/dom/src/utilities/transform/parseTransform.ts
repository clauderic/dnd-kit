import type {Coordinates} from '@dnd-kit/geometry';

import {parseScale} from './parseScale.ts';
import {parseTranslate} from './parseTranslate.ts';

export interface Transform extends Coordinates {
  z?: number;
  scaleX: number;
  scaleY: number;
}

export function parseTransform(computedStyles: {
  scale?: string;
  transform: string;
  translate?: string;
}): Transform | null {
  const {scale, transform, translate} = computedStyles;
  const parsedScale = parseScale(scale);
  const parsedTranslate = parseTranslate(translate);
  const parsedMatrix = parseTransformMatrix(transform);

  if (!parsedMatrix && !parsedScale && !parsedTranslate) {
    return null;
  }

  return {
    x: (parsedTranslate?.x ?? 0) + (parsedMatrix?.x ?? 0),
    y: (parsedTranslate?.y ?? 0) + (parsedMatrix?.y ?? 0),
    z: parsedTranslate?.z ?? 0,
    scaleX: (parsedScale?.x ?? 1) * (parsedMatrix?.scaleX ?? 1),
    scaleY: (parsedScale?.y ?? 1) * (parsedMatrix?.scaleY ?? 1),
  };
}

function parseTransformMatrix(transform: string) {
  const is3d = transform.startsWith('matrix3d(');

  if (!is3d && !transform.startsWith('matrix(')) return null;

  const values = transform.slice(is3d ? 9 : 7, -1).split(', ');

  return {
    x: +values[is3d ? 12 : 4],
    y: +values[is3d ? 13 : 5],
    scaleX: +values[0],
    scaleY: +values[is3d ? 5 : 3],
  };
}
