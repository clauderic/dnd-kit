/** @jest-environment jsdom */

import React, {memo, Profiler} from 'react';
import {render, unmountComponentAtNode} from 'react-dom';
import {act} from 'react-dom/test-utils';
import type {Transform} from '@dnd-kit/utilities';

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  useDraggable,
  useSensor,
  useSensors,
} from '../src';

describe('DndContext transform', () => {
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

  it('does not re-render ActiveDraggableContext consumers on renders without drag movement', () => {
    const onOverlayRender = jest.fn();
    const MemoizedOverlay = memo(function MemoizedOverlay() {
      return (
        <Profiler id="overlay" onRender={onOverlayRender}>
          <DragOverlay />
        </Profiler>
      );
    });
    function Parent({label}: {label: string}) {
      return (
        <DndContext>
          <span>{label}</span>
          <MemoizedOverlay />
        </DndContext>
      );
    }

    act(() => {
      render(<Parent label="first" />, root);
    });
    onOverlayRender.mockClear();

    act(() => {
      render(<Parent label="second" />, root);
    });
    act(() => {
      render(<Parent label="third" />, root);
    });

    expect(root.textContent).toContain('third');
    expect(onOverlayRender).not.toHaveBeenCalled();
  });

  it('gives the dragged item a new transform on every pointer move', () => {
    const transforms: (Transform | null)[] = [];
    function Item() {
      const {attributes, listeners, setNodeRef, transform} = useDraggable({
        id: 'item',
      });
      transforms.push(transform);
      return (
        <button ref={setNodeRef} {...attributes} {...listeners}>
          item
        </button>
      );
    }
    function App() {
      const sensors = useSensors(
        useSensor(MouseSensor, {activationConstraint: {distance: 2}})
      );
      return (
        <DndContext sensors={sensors}>
          <Item />
        </DndContext>
      );
    }

    act(() => {
      render(<App />, root);
    });
    const item = root.querySelector('button')!;
    const mouse = (type: string, target: EventTarget, x: number, y: number) =>
      act(() => {
        target.dispatchEvent(
          new MouseEvent(type, {
            bubbles: true,
            button: 0,
            clientX: x,
            clientY: y,
          })
        );
      });

    mouse('mousedown', item, 0, 0);
    mouse('mousemove', document, 0, 10);

    mouse('mousemove', document, 0, 30);
    const firstMove = transforms[transforms.length - 1];
    expect(firstMove).toEqual({x: 0, y: 30, scaleX: 1, scaleY: 1});

    mouse('mousemove', document, 20, 30);
    const secondMove = transforms[transforms.length - 1];
    expect(secondMove).toEqual({x: 20, y: 30, scaleX: 1, scaleY: 1});
    expect(secondMove).not.toBe(firstMove);

    mouse('mouseup', document, 20, 30);
    expect(transforms[transforms.length - 1]).toBeNull();
  });
});
