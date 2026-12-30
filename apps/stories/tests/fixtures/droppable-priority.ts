import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {DragDropProvider, useDroppable} from '@dnd-kit/react';
import type {} from '../../../stories-shared/tests/fixtures/droppable-priority.ts';

window.mountDroppable = (initialPriority) => {
  const root = createRoot(
    document.body.appendChild(document.createElement('div'))
  );
  let droppable: ReturnType<typeof useDroppable>['droppable'];

  function Target({priority}: {priority: number | undefined}) {
    droppable = useDroppable({
      id: 'target',
      collisionPriority: priority,
    }).droppable;
    return null;
  }
  const render = (priority: number | undefined) =>
    flushSync(() =>
      root.render(
        createElement(DragDropProvider, null, createElement(Target, {priority}))
      )
    );
  render(initialPriority);

  return {
    get priority() {
      return droppable.collisionPriority;
    },
    async setPriority(priority) {
      render(priority);
    },
  };
};
