/** @jest-environment jsdom */

import React, {memo} from 'react';
import {render, unmountComponentAtNode} from 'react-dom';
import {act} from 'react-dom/test-utils';
import {DndContext} from '@dnd-kit/core';
import {SortableContext, useSortable} from '../src';

it('does not notify idle sortables twice when an item is inserted', () => {
  const root = document.createElement('div');
  document.body.appendChild(root);
  let renders = 0;
  const Row = memo(function Row({id}: {id: string}) {
    useSortable({id});
    renders++;
    return null;
  });
  const ids = ['one', 'two', 'three'];
  const tree = (items: string[]) => (
    <DndContext>
      <SortableContext items={items}>
        {items.map((id) => (
          <Row key={id} id={id} />
        ))}
      </SortableContext>
    </DndContext>
  );
  try {
    act(() => render(tree(ids), root));
    renders = 0;
    act(() => render(tree(['new', ...ids]), root));
    expect(renders).toBe(4);
  } finally {
    act(() => {
      unmountComponentAtNode(root);
    });
    root.remove();
  }
});
