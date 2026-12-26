import {describe, expect, it} from 'bun:test';
import {createRenderer, defineComponent, h, nextTick, shallowRef} from 'vue';

import {
  closestCenter,
  defaultCollisionDetection,
  pointerIntersection,
} from '@dnd-kit/collision';
import {DragDropProvider, useDroppable} from '@dnd-kit/vue';
import {useSortable} from '@dnd-kit/vue/sortable';

// The composables need a provider, but nothing here needs a DOM.
const {createApp} = createRenderer<object, object>({
  createElement: () => ({}),
  createText: () => ({}),
  createComment: () => ({}),
  insert: () => {},
  remove: () => {},
  patchProp: () => {},
  setText: () => {},
  setElementText: () => {},
  parentNode: () => null,
  nextSibling: () => null,
});

function withProvider<T>(composable: () => T): T {
  let result!: T;
  const Child = defineComponent(() => {
    result = composable();
    return () => null;
  });
  const app = createApp({
    render: () => h(DragDropProvider, null, () => h(Child)),
  });
  app.config.throwUnhandledErrorInProduction = true;
  app.mount({});
  return result;
}

describe('function options', () => {
  it('passes a collision detector and an accept function through', () => {
    const accept = (source: {type?: unknown}) => source.type === 'item';
    const {droppable} = withProvider(() =>
      useDroppable({id: 'a', accept, collisionDetector: pointerIntersection})
    );

    expect(droppable.value.collisionDetector).toBe(pointerIntersection);
    expect(droppable.value.accept).toBe(accept);
  });

  it('passes a plugins function the default plugins', () => {
    let received: unknown;
    withProvider(() =>
      useSortable({
        id: 'a',
        index: 0,
        plugins: (defaults) => {
          received = defaults;
          return defaults;
        },
      })
    );

    expect(Array.isArray(received)).toBe(true);
  });

  it('still reads getters', () => {
    const {droppable} = withProvider(() =>
      useDroppable({
        id: () => 'a',
        collisionDetector: () => pointerIntersection,
      })
    );

    expect(droppable.value.id).toBe('a');
    expect(droppable.value.collisionDetector).toBe(pointerIntersection);
  });

  it('keeps the sortable collision detector in sync', async () => {
    const detector = shallowRef<typeof closestCenter | undefined>(
      pointerIntersection
    );
    const {sortable} = withProvider(() =>
      useSortable({id: 'a', index: 0, collisionDetector: detector})
    );

    detector.value = closestCenter;
    await nextTick();
    expect(sortable.value.droppable.collisionDetector).toBe(closestCenter);

    detector.value = undefined;
    await nextTick();
    expect(sortable.value.droppable.collisionDetector).toBe(
      defaultCollisionDetection
    );
  });
});
