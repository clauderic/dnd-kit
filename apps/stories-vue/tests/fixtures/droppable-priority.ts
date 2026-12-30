import {createApp, h, nextTick, ref} from 'vue';
import {DragDropProvider, useDroppable} from '@dnd-kit/vue';
import type {} from '../../../stories-shared/tests/fixtures/droppable-priority.ts';

window.mountDroppable = (initialPriority) => {
  const priority = ref(initialPriority);
  let droppable: ReturnType<typeof useDroppable>['droppable'];

  const Target = {
    setup() {
      droppable = useDroppable({
        id: 'target',
        element: document.body,
        collisionPriority: priority,
      }).droppable;
      return () => null;
    },
  };
  createApp({
    render: () => h(DragDropProvider, null, () => h(Target)),
  }).mount(document.body);

  return {
    get priority() {
      return droppable.value.collisionPriority;
    },
    setPriority(value) {
      priority.value = value;
      return nextTick();
    },
  };
};
