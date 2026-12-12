import {createComponent, createSignal, flush} from 'solid-js';
import {render} from '@solidjs/web';
import {
  DragDropProvider,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useDragDropManager,
  useDragDropMonitor,
  type DragDropManager,
} from '@dnd-kit/solid';
import {useSortable} from '@dnd-kit/solid/sortable';

async function testProvider() {
  const [updated, setUpdated] = createSignal(false);
  const calls: string[] = [];
  let manager!: DragDropManager;
  let mounts = 0;
  let moved = false;

  function Child() {
    mounts++;
    manager = useDragDropManager()!;
    useDraggable({id: 'item'});
    useDragDropMonitor({
      get onDragStart() {
        return updated()
          ? () => calls.push('new monitor')
          : () => calls.push('old monitor');
      },
    });
    return null;
  }

  const dispose = render(
    () =>
      createComponent(DragDropProvider, {
        plugins: [],
        get sensors() {
          return updated() ? [KeyboardSensor] : [];
        },
        get onDragStart() {
          return updated()
            ? () => calls.push('new provider')
            : () => calls.push('old provider');
        },
        onDragMove() {
          moved = true;
        },
        get children() {
          return createComponent(Child, {});
        },
      }),
    document.body
  );

  const original = manager;
  function dispatch() {
    original.monitor.dispatch('dragstart', {
      cancelable: false,
      operation: original.dragOperation.snapshot(),
    });
    return calls.splice(0).sort();
  }

  const before = dispatch();
  setUpdated(true);
  flush();
  const after = dispatch();
  const registered = original.registry.draggables.has('item');
  const configured = original.sensors[0] instanceof KeyboardSensor;

  // Dispose before Solid flushes the update queued by the dragmove callback.
  original.monitor.dispatch('dragmove', {
    operation: original.dragOperation.snapshot(),
    cancelable: false,
    defaultPrevented: false,
    preventDefault() {},
  });
  let settled = false;
  original.renderer.rendering.then(() => {
    settled = true;
  });
  dispose();
  flush();
  await new Promise(requestAnimationFrame);

  return {
    moved,
    settled,
    mounts,
    sameManager: original === manager,
    registered,
    configured,
    before,
    after,
    disposed: dispatch(),
    unregistered: !original.registry.draggables.has('item'),
  };
}

function testElementInputs() {
  const first = document.createElement('button');
  const second = document.createElement('button');
  const [element, setElement] = createSignal<Element | undefined>(first);
  let read!: () => (Element | undefined)[];

  function Child() {
    const {draggable} = useDraggable({
      id: 'source',
      get element() {
        return element();
      },
    });
    const {droppable} = useDroppable({
      id: 'target',
      get element() {
        return element();
      },
    });
    const {sortable} = useSortable({
      id: 'sortable',
      index: 0,
      get handle() {
        return element();
      },
    });
    read = () => [
      draggable.element,
      droppable.element,
      sortable.draggable.handle,
    ];
    return null;
  }

  const dispose = render(
    () =>
      createComponent(DragDropProvider, {
        plugins: [],
        sensors: [],
        get children() {
          return createComponent(Child, {});
        },
      }),
    document.body
  );

  try {
    const initial = read().every((node) => node === first);
    setElement(second);
    flush();
    const updated = read().every((node) => node === second);
    setElement(undefined);
    flush();
    const cleared = read().every((node) => node === undefined);
    return {initial, updated, cleared};
  } finally {
    dispose();
  }
}

declare global {
  interface Window {
    testProvider: typeof testProvider;
    testElementInputs: typeof testElementInputs;
  }
}

window.testProvider = testProvider;
window.testElementInputs = testElementInputs;
