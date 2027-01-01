/** @jest-environment jsdom */

import React, {memo, useContext} from 'react';
import {render, unmountComponentAtNode} from 'react-dom';
import {act} from 'react-dom/test-utils';
import {DndContext, useDndContext} from '@dnd-kit/core';

import {Context, SortableContext} from '../src/components/SortableContext';
import {useSortable} from '../src';

jest.mock('@dnd-kit/core', () => {
  const actual =
    jest.requireActual<typeof import('@dnd-kit/core')>('@dnd-kit/core');

  return {...actual, useDndContext: jest.fn(actual.useDndContext)};
});

describe('SortableContext', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement('div');
    document.body.appendChild(root);
  });

  afterEach(() => {
    act(() => {
      unmountComponentAtNode(root);
    });
    root.remove();
    (useDndContext as jest.Mock).mockImplementation(
      jest.requireActual('@dnd-kit/core').useDndContext
    );
  });

  it('does not notify idle sortables twice when an item is inserted', () => {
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

    act(() => {
      render(tree(ids), root);
    });
    renders = 0;
    act(() => {
      render(tree(['new', ...ids]), root);
    });

    // The inserted row renders once, and each existing row re-renders once
    expect(renders).toBe(4);
  });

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

    act(() => {
      render(tree(['one', 'two']), root);
    });
    expect(disabled).toBe(false);

    act(() => {
      render(tree(['one', 'two', 'three']), root);
    });
    expect(disabled).toBe(true);
    expect(measure).toHaveBeenLastCalledWith(['one', 'two', 'three']);

    (useDndContext as jest.Mock).mockReturnValue({
      ...dnd,
      active: {id: 'external'},
    });
    act(() => {
      render(tree(['one', 'two', 'three']), root);
    });
    expect(disabled).toBe(true);
  });
});
