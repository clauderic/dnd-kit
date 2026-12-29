/** @jest-environment jsdom */

import React, {memo, useContext, useState} from 'react';
import {render, unmountComponentAtNode} from 'react-dom';
import {act} from 'react-dom/test-utils';

import {ActiveDraggableContext, DndContext} from '../src/components/DndContext';
import {InternalContext, PublicContext} from '../src/store';
import {useDraggable, useDroppable} from '../src/hooks';

describe('DndContext', () => {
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
  });

  it('does not re-render memoized consumers when re-rendered while idle', () => {
    const renders = {
      activeDraggable: 0,
      internal: 0,
      public: 0,
      draggable: 0,
      droppable: 0,
    };

    const ActiveDraggableConsumer = memo(() => {
      renders.activeDraggable++;
      useContext(ActiveDraggableContext);
      return null;
    });
    const InternalConsumer = memo(() => {
      renders.internal++;
      useContext(InternalContext);
      return null;
    });
    const PublicConsumer = memo(() => {
      renders.public++;
      useContext(PublicContext);
      return null;
    });
    const Draggable = memo(() => {
      renders.draggable++;
      const {setNodeRef} = useDraggable({id: 'draggable'});
      return <div ref={setNodeRef} />;
    });
    const Droppable = memo(() => {
      renders.droppable++;
      const {setNodeRef} = useDroppable({id: 'droppable'});
      return <div ref={setNodeRef} />;
    });

    let rerender: () => void;

    function App() {
      const [, setCount] = useState(0);
      rerender = () => setCount((count) => count + 1);

      return (
        <DndContext>
          <ActiveDraggableConsumer />
          <InternalConsumer />
          <PublicConsumer />
          <Draggable />
          <Droppable />
        </DndContext>
      );
    }

    act(() => {
      render(<App />, root);
    });

    const initialRenders = {...renders};

    for (let i = 0; i < 3; i++) {
      act(() => {
        rerender();
      });
    }

    expect(renders).toEqual(initialRenders);
  });
});
