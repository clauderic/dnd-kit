/** @jest-environment jsdom */

import React, {useContext} from 'react';
import {render, unmountComponentAtNode} from 'react-dom';
import {act} from 'react-dom/test-utils';
import {useDndContext} from '@dnd-kit/core';
import {Context, SortableContext} from '../src/components/SortableContext';

jest.mock('@dnd-kit/core', () => ({
  ...jest.requireActual<typeof import('@dnd-kit/core')>('@dnd-kit/core'),
  useDndContext: jest.fn(),
}));

it('disables transforms and remeasures changed items during a drag', () => {
  const measure = jest.fn();
  const dnd = {
    active: {id: 'one'},
    over: {id: 'one'},
    dragOverlay: {rect: null},
    droppableRects: new Map(),
    measureDroppableContainers: measure,
  };
  (useDndContext as jest.Mock).mockReturnValue(dnd);
  const root = document.createElement('div');
  document.body.appendChild(root);
  let disabled = false;
  function Probe() {
    disabled = useContext(Context).disableTransforms;
    return null;
  }
  const tree = (items: string[]) => (
    <SortableContext items={items}>
      <Probe />
    </SortableContext>
  );
  try {
    act(() => render(tree(['one', 'two']), root));
    expect(disabled).toBe(false);
    act(() => render(tree(['one', 'two', 'three']), root));
    expect(disabled).toBe(true);
    expect(measure).toHaveBeenLastCalledWith(['one', 'two', 'three']);
    (useDndContext as jest.Mock).mockReturnValue({
      ...dnd,
      active: {id: 'external'},
      over: {id: 'one'},
    });
    act(() => render(tree(['one', 'two', 'three']), root));
    expect(disabled).toBe(true);
  } finally {
    act(() => {
      unmountComponentAtNode(root);
    });
    root.remove();
  }
});
