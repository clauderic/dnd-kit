import {flushSync, mount, tick} from 'svelte';
import type {Droppable} from '@dnd-kit/dom';
import type {} from '../../../stories-shared/tests/fixtures/droppable-priority.ts';
import DroppablePriority from './DroppablePriority.svelte';

window.mountDroppable = (initialPriority) => {
  let droppable: Droppable;
  const component = mount(DroppablePriority, {
    target: document.body,
    props: {
      priority: initialPriority,
      register: (value: Droppable) => {
        droppable = value;
      },
    },
  });
  flushSync();

  return {
    get priority() {
      return droppable.collisionPriority;
    },
    setPriority(value) {
      component.setPriority(value);
      return tick();
    },
  };
};
