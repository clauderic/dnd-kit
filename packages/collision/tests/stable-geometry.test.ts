import {afterEach, describe, expect, it} from 'bun:test';
import {
  CollisionPriority,
  CollisionType,
  DragDropManager,
  Droppable,
  Modifier,
} from '@dnd-kit/abstract';
import {Point, Rectangle, type Shape} from '@dnd-kit/geometry';
import {
  closestCenter,
  closestCorners,
  defaultCollisionDetection,
  directionBiased,
  pointerDistance,
  pointerIntersection,
  shapeIntersection,
} from '@dnd-kit/collision';

const managers: DragDropManager<any, any>[] = [];
afterEach(() => managers.splice(0).forEach((manager) => manager.destroy()));

function setup(shape = new Rectangle(180, 20, 100, 60)) {
  const manager = new DragDropManager();
  managers.push(manager);
  const {dragOperation} = manager;
  dragOperation.position.reset({x: 231, y: 50});
  dragOperation.shape = shape;
  const target = (id: string, shape: Shape) => {
    const droppable = new Droppable(
      {id, register: false, collisionDetector: defaultCollisionDetection},
      manager
    );
    droppable.shape = shape;
    return {droppable, dragOperation};
  };
  return {manager, dragOperation, target};
}

describe('Default collision geometry', () => {
  it('keeps gap affinity when auto-height columns gain and lose children', () => {
    const {target} = setup();
    const a = target('A', new Rectangle(0, 0, 220, 280));
    const b = target('B', new Rectangle(252, 0, 220, 128));
    const before = [
      defaultCollisionDetection(a)!,
      defaultCollisionDetection(b)!,
    ];
    expect(before[0].value).toBeGreaterThan(before[1].value);

    a.droppable.shape = new Rectangle(0, 0, 220, 204);
    b.droppable.shape = new Rectangle(252, 0, 220, 204);
    expect([
      defaultCollisionDetection(a),
      defaultCollisionDetection(b),
    ]).toEqual(before);
  });

  it('has finite scores at zero distance and equal scores for equidistant edges', () => {
    const {target} = setup(new Rectangle(0, 0, 400, 100));
    const a = target('A', new Rectangle(0, 0, 220, 100));
    const b = target('B', new Rectangle(242, 0, 1000, 10000));
    expect(shapeIntersection(a)!.value).toBe(shapeIntersection(b)!.value);
    const overlap = target('overlap', new Rectangle(200, 0, 100, 100));
    expect(shapeIntersection(overlap)!.value).toBe(1);
  });

  it('still requires positive intersection area, including at touching edges', () => {
    const {target} = setup(new Rectangle(180, 20, 40, 60));
    expect(
      shapeIntersection(target('touch', new Rectangle(220, 0, 10, 100)))
    ).toBeNull();
    expect(
      shapeIntersection(target('empty', new Rectangle(200, 20, 0, 60)))
    ).toBeNull();
  });

  it('keeps pointer containment and priority unchanged', () => {
    const {target} = setup();
    const input = target('inside', new Rectangle(220, 0, 20, 100));
    const explicit = pointerIntersection(input)!;
    expect(defaultCollisionDetection(input)).toEqual({
      ...explicit,
      value: 1 / (1 + 20 * 100),
    });
    expect(explicit.value).toBe(1);
    expect(defaultCollisionDetection(input)!.priority).toBe(
      CollisionPriority.High
    );
    expect(defaultCollisionDetection(input)!.type).toBe(
      CollisionType.PointerIntersection
    );
  });

  it('keeps a nested rectangle ahead of its parent as their centers move', () => {
    const {dragOperation, target} = setup();
    dragOperation.position.current = {x: 458, y: 419};
    const parent = target('parent', new Rectangle(150, 259, 355, 636));
    const child = target('child', new Rectangle(163, 418, 329, 129));
    const explicit = () =>
      pointerIntersection(child)!.value - pointerIntersection(parent)!.value;
    expect(explicit()).toBeGreaterThan(0);
    expect(defaultCollisionDetection(child)!.value).toBeGreaterThan(
      defaultCollisionDetection(parent)!.value
    );

    // Dimensions from the reported empty-container transfer. The child grows
    // while its parent shrinks because the source no longer occupies a sibling.
    child.droppable.shape = new Rectangle(163, 418, 329, 343);
    parent.droppable.shape = new Rectangle(150, 259, 355, 553);
    expect(explicit()).toBeLessThan(0);
    expect(defaultCollisionDetection(child)!.value).toBeGreaterThan(
      defaultCollisionDetection(parent)!.value
    );
  });

  it('enters and leaves a nested pointer target on the first subpixel crossing', () => {
    const {dragOperation, target} = setup(new Rectangle(450, 400, 10, 10));
    const child = target('child', new Rectangle(163, 418, 329, 343));
    for (const y of [418.125, 417.875, 418.125, 417.875]) {
      dragOperation.position.current = {x: 458, y};
      expect(
        defaultCollisionDetection(child)?.type ===
          CollisionType.PointerIntersection
      ).toBe(y >= 418);
    }
  });

  it('preserves center ranking for a custom shape with rectangular bounds', () => {
    const {target} = setup();
    class CustomShape extends Rectangle {
      containsPoint(point: {x: number; y: number}) {
        return super.containsPoint(point);
      }
    }
    const input = target('custom', new CustomShape(220, 0, 20, 100));
    expect(defaultCollisionDetection(input)).toEqual(
      pointerIntersection(input)
    );
  });

  it('destination resizing changes the visual but does not admit a new default candidate', () => {
    const {dragOperation, target} = setup(new Rectangle(200, 20, 40, 60));
    const input = target('left', new Rectangle(100, 0, 90, 100));
    expect(defaultCollisionDetection(input)).toBeNull();
    const resized = new Rectangle(160, 20, 120, 60);
    dragOperation.shape = resized;
    expect(defaultCollisionDetection(input)).toBeNull();
    expect(shapeIntersection(input)).not.toBeNull();
    expect(dragOperation.shape!.current).toBe(resized);
  });

  it('moves the established footprint on the first subpixel input', () => {
    const {dragOperation, target} = setup(new Rectangle(200, 20, 40, 60));
    const input = target('left', new Rectangle(100, 0, 100, 100));
    expect(defaultCollisionDetection(input)).toBeNull();
    dragOperation.position.current = {x: 230.75, y: 50};
    expect(defaultCollisionDetection(input)).not.toBeNull();
    dragOperation.position.current = {x: 231, y: 50};
    expect(defaultCollisionDetection(input)).toBeNull();
  });

  it('uses the resolved modifier transform and global scaled dimensions', () => {
    const initial = new Rectangle(200, 20, 40, 60);
    initial.scale = {x: 2, y: 2};
    const {manager, dragOperation, target} = setup(initial);
    class Offset extends Modifier {
      apply() {
        return {x: -20, y: 0};
      }
    }
    dragOperation.modifiers = [new Offset(manager)];
    const input = target('left', new Rectangle(100, 0, 100, 100));
    expect(defaultCollisionDetection(input)).not.toBeNull();
    expect(dragOperation.shape!.initial).toBe(initial);
    expect(initial.boundingRectangle.left).toBe(200);
    expect(initial.scale).toEqual({x: 2, y: 2});
  });

  it('rebases the footprint when shape history is explicitly reset', () => {
    const {dragOperation, target} = setup(new Rectangle(200, 20, 40, 60));
    const input = target('left', new Rectangle(100, 0, 90, 100));
    expect(defaultCollisionDetection(input)).toBeNull();
    dragOperation.shape = null;
    dragOperation.shape = new Rectangle(160, 20, 120, 60);
    expect(defaultCollisionDetection(input)).not.toBeNull();
  });

  it('preserves custom shape semantics and identities instead of using their bounds', () => {
    const {dragOperation, target} = setup();
    let received: Shape | undefined;
    class CustomShape extends Rectangle {
      intersectionArea(other: Shape) {
        received = other;
        return 0;
      }
    }
    const shape = new CustomShape(0, 0, 400, 100);
    dragOperation.shape = null;
    dragOperation.shape = shape;
    const input = target('A', new Rectangle(0, 0, 220, 100));
    expect(defaultCollisionDetection(input)).toBeNull();
    expect(Object.is(received, input.droppable.shape)).toBe(true);
    expect(dragOperation.shape!.current).toBe(shape);
  });

  it('honors a custom translation even when other rectangle operations are inherited', () => {
    class OffsetRectangle extends Rectangle {
      translate(x: number, y: number) {
        return super.translate(x + 100, y);
      }
    }
    const {target} = setup(new OffsetRectangle(0, 0, 20, 20));
    const input = target('offset', new Rectangle(100, 0, 10, 10));
    expect(defaultCollisionDetection(input)?.type).toBe(
      CollisionType.ShapeIntersection
    );
    expect(shapeIntersection(input)).toBeNull();
  });
});

describe('Distance detectors', () => {
  it('averages corresponding corner distances and falls back to the pointer', () => {
    const source = new Rectangle(-2.3, 5.4, 9.1, 17.2);
    const {dragOperation, target} = setup(source);
    const bounds = new Rectangle(3.4, -22.1, 41.3, 3.8);
    const input = target('corners', bounds);

    function expectScore(corners: Point[]) {
      const total = bounds.corners.reduce(
        (sum, point, i) => sum + Point.distance(point, corners[i]),
        0
      );
      expect(closestCorners(input)).toEqual({
        id: 'corners',
        value: 1 / (total / 4),
        type: CollisionType.Collision,
        priority: CollisionPriority.Normal,
      });
    }

    expectScore(source.corners);
    dragOperation.shape = null;
    expectScore(Array(4).fill(dragOperation.position.current));
  });

  it('preserves exact-match scores, direction filtering, and intersection precedence', () => {
    const bounds = new Rectangle(222, 40, 20, 20);
    const {dragOperation, target} = setup(bounds);
    const input = target('same', bounds);
    expect(directionBiased(input)).toEqual(defaultCollisionDetection(input));
    dragOperation.position.current = {x: 232, y: 50};
    expect(directionBiased(input)?.value).toBe(1);
    expect(
      directionBiased(target('left', new Rectangle(0, 40, 20, 20)))
    ).toBeNull();
    expect(closestCorners(input)?.value).toBe(Infinity);
    expect(pointerDistance(input)?.value).toBe(Infinity);
    expect(closestCenter(input)).toEqual(defaultCollisionDetection(input));
    const far = target('right', new Rectangle(322, 40, 20, 20));
    expect(closestCenter(far)?.value).toBe(1 / 100);
    dragOperation.shape = null;
    expect(directionBiased(input)).toBeNull();
    expect(closestCenter(far)).toEqual(pointerDistance(far));
  });

  it('skips an unmeasured droppable', () => {
    const {target} = setup();
    const input = target('unmeasured', new Rectangle(0, 0, 400, 400));
    input.droppable.shape = undefined;
    for (const detector of [
      closestCorners,
      closestCenter,
      directionBiased,
      pointerDistance,
      pointerIntersection,
      shapeIntersection,
      defaultCollisionDetection,
    ]) {
      expect(detector(input)).toBeNull();
    }
  });
});
