/**
 * @jest-environment jsdom
 */
import React from 'react';
import ReactDOM from 'react-dom';
import {act} from 'react-dom/test-utils';

import {
  closestCenter,
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '../src';
import type {DragEndEvent} from '../src';

interface Root {
  render(children: React.ReactNode): void;
  unmount(): void;
}

const {createRoot} = require('react-dom/client') as {
  createRoot(container: Element): Root;
};

const rects: Record<string, {top: number; left: number}> = {
  draggable: {top: 50, left: 0},
  'droppable-a': {top: 0, left: 0},
  'droppable-b': {top: 200, left: 0},
};
const width = 100;
const height = 50;

function Draggable() {
  const {attributes, listeners, setNodeRef} = useDraggable({id: 'draggable'});

  return (
    <div
      ref={setNodeRef}
      data-rect="draggable"
      {...attributes}
      {...listeners}
    />
  );
}

function Droppable({id}: {id: string}) {
  const {setNodeRef} = useDroppable({id});

  return <div ref={setNodeRef} data-rect={id} />;
}

function App({onDragEnd}: {onDragEnd(event: DragEndEvent): void}) {
  const sensors = useSensors(useSensor(PointerSensor));

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <Droppable id="droppable-a" />
      <Draggable />
      <Droppable id="droppable-b" />
    </DndContext>
  );
}

function createPointerEvent(type: string, clientY: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: width / 2,
    clientY,
  });

  Object.defineProperty(event, 'isPrimary', {value: true});

  return event;
}

const renderers = {
  'concurrent root': (container: Element) => {
    const root = createRoot(container);

    return {
      render: (children: React.ReactNode) => root.render(children),
      unmount: () => root.unmount(),
    };
  },
  // Runs as React 17 would, and warns that ReactDOM.render is deprecated
  'legacy root': (container: Element) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    return {
      render: (children: React.ReactNode) =>
        ReactDOM.render(children as React.ReactElement, container),
      unmount: () => ReactDOM.unmountComponentAtNode(container),
    };
  },
};

describe.each(Object.entries(renderers))(
  'DndContext (%s)',
  (_, createRenderer) => {
    const originalGetBoundingClientRect =
      Element.prototype.getBoundingClientRect;
    let container: HTMLElement;
    let renderer: Root;

    beforeAll(() => {
      (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

      Element.prototype.getBoundingClientRect = function () {
        const rect = rects[this.getAttribute('data-rect') ?? ''];

        if (!rect) {
          return originalGetBoundingClientRect.call(this);
        }

        return {
          ...rect,
          x: rect.left,
          y: rect.top,
          width,
          height,
          right: rect.left + width,
          bottom: rect.top + height,
          toJSON: () => rect,
        };
      };
    });

    afterAll(() => {
      Element.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    });

    beforeEach(() => {
      container = document.createElement('div');
      document.body.appendChild(container);
      renderer = createRenderer(container);
    });

    afterEach(() => {
      act(() => renderer.unmount());
      container.remove();
      jest.restoreAllMocks();
    });

    async function startDrag(onDragEnd: (event: DragEndEvent) => void) {
      act(() => renderer.render(<App onDragEnd={onDragEnd} />));

      const draggable = container.querySelector('[data-rect="draggable"]')!;
      const initialY = rects.draggable.top + height / 2;

      act(() => {
        draggable.dispatchEvent(createPointerEvent('pointerdown', initialY));
      });

      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

      return initialY;
    }

    it('resolves the drop against a move that was rendered before the release', async () => {
      const onDragEnd = jest.fn();
      const initialY = await startDrag(onDragEnd);
      const targetY = initialY + 150;

      act(() => {
        document.dispatchEvent(createPointerEvent('pointermove', targetY));
      });

      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

      act(() => {
        document.dispatchEvent(createPointerEvent('pointerup', targetY));
      });

      expect(onDragEnd).toHaveBeenCalledTimes(1);
      expect(onDragEnd.mock.calls[0][0].over?.id).toBe('droppable-b');
    });

    it('resolves the drop against a move that was not rendered before the release', async () => {
      const onDragEnd = jest.fn();
      const initialY = await startDrag(onDragEnd);
      const targetY = initialY + 150;

      await act(async () => {
        document.dispatchEvent(createPointerEvent('pointermove', targetY));
        document.dispatchEvent(createPointerEvent('pointerup', targetY));
      });

      expect(onDragEnd).toHaveBeenCalledTimes(1);
      expect(onDragEnd.mock.calls[0][0].over?.id).toBe('droppable-b');
      expect(onDragEnd.mock.calls[0][0].delta).toMatchObject({x: 0, y: 150});
    });
  }
);
