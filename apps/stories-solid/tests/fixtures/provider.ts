import {createComponent, createRoot, createSignal, flush} from 'solid-js';
import {render} from '@solidjs/web';
import {Feedback} from '@dnd-kit/dom';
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

function testSortableOptions() {
  return createRoot((dispose) => {
    const [draggable, setDraggable] = createSignal(false);
    const [droppable, setDroppable] = createSignal(false);
    const [duration, setDuration] = createSignal(100);
    const [clone, setClone] = createSignal(false);
    const {sortable} = useSortable({
      id: 'item',
      index: 0,
      disabled: {
        get draggable() {
          return draggable();
        },
        get droppable() {
          return droppable();
        },
      },
      transition: {
        get duration() {
          return duration();
        },
      },
      plugins: (defaults) =>
        clone()
          ? [...defaults, Feedback.configure({feedback: 'clone'})]
          : defaults,
    });

    try {
      flush();
      const defaults = sortable.draggable.plugins;
      // Each change must trigger the effect on its own, with stable options.
      setDraggable(true);
      flush();
      const dragDisabled = sortable.draggable.disabled;
      setDroppable(true);
      flush();
      const dropDisabled = sortable.droppable.disabled;
      setDuration(400);
      flush();
      const updatedDuration = sortable.transition?.duration;
      setClone(true);
      flush();
      const feedback = sortable.draggable.pluginConfig(Feedback)?.feedback;
      const keepsDefaults = defaults?.every((plugin) =>
        sortable.draggable.plugins?.includes(plugin)
      );

      return {
        dragDisabled,
        dropDisabled,
        updatedDuration,
        feedback,
        keepsDefaults,
      };
    } finally {
      dispose();
    }
  });
}

declare global {
  interface Window {
    testProvider: typeof testProvider;
    testSortableOptions: typeof testSortableOptions;
    testElementInputs: typeof testElementInputs;
  }
}

window.testProvider = testProvider;
window.testSortableOptions = testSortableOptions;
window.testElementInputs = testElementInputs;
