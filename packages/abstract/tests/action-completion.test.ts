import {afterEach, describe, expect, it} from 'bun:test';
import {
  DragDropManager,
  Draggable,
  Droppable,
  CollisionType,
  CollisionPriority,
  type DragEndEvent,
} from '@dnd-kit/abstract';
import {Rectangle} from '@dnd-kit/geometry';

async function flush() {
  for (let index = 0; index < 40; index++) await Promise.resolve();
}

const managers: DragDropManager<Draggable, Droppable>[] = [];
afterEach(async () => {
  for (const manager of managers.splice(0)) manager.destroy();
  await flush();
});

async function setup() {
  const manager = new DragDropManager();
  managers.push(manager);
  const source = new Draggable({id: 'source', register: false}, manager);
  source.register();
  for (const [index, id] of ['A', 'B', 'C'].entries()) {
    const target = new Droppable(
      {
        id,
        register: false,
        collisionDetector: ({droppable, dragOperation}) =>
          droppable.shape?.containsPoint(dragOperation.position.current)
            ? {
                id: droppable.id,
                value: 1,
                type: CollisionType.PointerIntersection,
                priority: CollisionPriority.Normal,
              }
            : null,
      },
      manager
    );
    target.shape = new Rectangle(index * 200, 0, 100, 100);
    target.register();
  }
  const ends: DragEndEvent[] = [];
  manager.monitor.addEventListener('dragend', (event) => ends.push(event));
  const start = async () => {
    manager.actions.start({source, coordinates: {x: 50, y: 50}});
    await flush();
    manager.dragOperation.shape = new Rectangle(45, 45, 10, 10);
    await flush();
    expect(manager.dragOperation.targetIdentifier).toBe('A');
  };
  await start();
  return {manager, ends, start};
}

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((a, b) => {
    resolve = a;
    reject = b;
  });
  return {promise, resolve, reject};
}

describe('Action completion', () => {
  it('still supports explicit collision queries in dragend', async () => {
    const {manager} = await setup();
    const targets: (string | number)[] = [];
    manager.monitor.addEventListener('dragend', () => {
      targets.push(manager.collisionObserver.computeCollisions()[0].id);
    });
    manager.actions.stop();
    expect(targets).toEqual(['A']);
  });

  for (const action of ['destroy', 'cancel']) {
    it(`stops collision delivery after a detector triggers ${action}`, async () => {
      const {manager, ends} = await setup();
      const {collisionObserver, dragOperation, monitor, registry} = manager;
      const calls: string[] = [];
      monitor.addEventListener('collision', () => calls.push('collision'));
      collisionObserver.disable();
      collisionObserver.enable();
      const a = registry.droppables.get('A')!;
      const detect = a.collisionDetector;
      a.collisionDetector = (input) => {
        const hit = detect(input);
        if (action === 'destroy') manager.destroy();
        else manager.actions.stop({canceled: true});
        return hit;
      };
      registry.droppables.get('B')!.collisionDetector = () => {
        calls.push('detector');
        return null;
      };
      dragOperation.shape = new Rectangle(46, 46, 10, 10);
      await flush();
      expect(ends).toHaveLength(1);
      expect(ends[0].canceled).toBe(true);
      expect(calls).toEqual([]);
    });
  }

  it('cancels when a collision pass fails while a drop waits for work', async () => {
    const {manager, ends} = await setup();
    const {actions, monitor, registry, collisionObserver} = manager;
    const work = deferred();
    monitor.addEventListener('dragmove', () => work.promise);
    actions.move({to: {x: 250, y: 50}});
    actions.stop();
    const target = registry.droppables.get('B')!;
    const detect = target.collisionDetector;
    target.collisionDetector = () => {
      throw new Error('detector failed');
    };
    expect(() => collisionObserver.forceUpdate()).toThrow('detector failed');
    target.collisionDetector = detect;
    work.resolve();
    await flush();
    expect(ends.map((end) => end.canceled)).toEqual([true]);
  });

  for (const during of ['detector', 'collision'] as const) {
    it(`commits the final target when a ${during} calls stop`, async () => {
      const {manager, ends} = await setup();
      const {actions, monitor, dragOperation, registry} = manager;
      if (during === 'collision') {
        monitor.addEventListener('collision', () => actions.stop());
      } else {
        const target = registry.droppables.get('B')!;
        const detect = target.collisionDetector!;
        target.collisionDetector = (input) => {
          actions.stop();
          return detect(input);
        };
      }
      dragOperation.position.current = {x: 250, y: 50};
      await flush();
      expect(ends).toHaveLength(1);
      expect(ends[0].operation.target?.id).toBe('B');
    });

    it(`cancels a drop when the final ${during} throws`, async () => {
      const {manager, ends, start} = await setup();
      const {actions, monitor, dragOperation, registry} = manager;
      const fail = () => {
        throw new Error(during);
      };
      const target = registry.droppables.get('B')!;
      const detect = target.collisionDetector;
      const remove = monitor.addEventListener('collision', () => {
        if (during === 'collision') fail();
      });
      if (during === 'detector') target.collisionDetector = fail;
      dragOperation.position.current = {x: 250, y: 50};
      expect(() => actions.stop()).toThrow(during);
      remove();
      target.collisionDetector = detect;
      await flush();
      expect(ends).toHaveLength(1);
      expect(ends[0].canceled).toBe(true);
      expect(dragOperation.status.idle).toBe(true);
      await start();
    });
  }

  for (const change of ['id', 'shape']) {
    it(`waits for the final ${change} change before choosing the drop target`, async () => {
      const {manager, ends} = await setup();
      const {actions, monitor, dragOperation, registry} = manager;
      dragOperation.position.current = {x: 250, y: 50};
      if (change === 'id') {
        registry.droppables.get('B')!.id = 'renamed';
      } else {
        const remove = monitor.addEventListener('collision', () => {
          remove();
          dragOperation.shape = new Rectangle(245, 45, 10, 10);
        });
      }
      actions.stop();
      await flush();
      expect(ends).toHaveLength(1);
      expect(ends[0].operation.target?.id).toBe(
        change === 'id' ? 'renamed' : 'B'
      );
    });
  }

  it('orders relative input handlers internally and drains accepted commands before drop', async () => {
    const {manager, ends} = await setup();
    const render = deferred();
    const positions: number[] = [];
    manager.monitor.addEventListener('dragmove', async (event) => {
      event.preventDefault();
      positions.push(manager.dragOperation.position.current.x);
      if (positions.length === 1) await render.promise;
      manager.dragOperation.position.current = {
        x: manager.dragOperation.position.current.x + 200,
        y: 50,
      };
    });
    manager.actions.move({by: {x: 200, y: 0}});
    manager.actions.move({by: {x: 200, y: 0}});
    manager.actions.stop();
    await flush();
    expect(positions).toEqual([50]);
    expect(ends).toHaveLength(0);
    render.resolve();
    await flush();
    expect(positions).toEqual([50, 250]);
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.target?.id).toBe('C');
  });

  it('discards undispatched relative commands on cancellation', async () => {
    const {manager, start} = await setup();
    const render = deferred();
    let calls = 0;
    const unsubscribe = manager.monitor.addEventListener('dragmove', () => {
      calls++;
      return render.promise;
    });
    manager.actions.move({by: {x: 200, y: 0}});
    manager.actions.move({by: {x: 200, y: 0}});
    manager.actions.stop({canceled: true});
    unsubscribe();
    await flush();
    await start();
    render.resolve();
    await flush();
    expect(calls).toBe(1);
    expect(manager.dragOperation.position.current).toEqual({x: 50, y: 50});
  });

  it('keeps default motion immediate and never replays old input after asynchronous work', async () => {
    const {manager} = await setup();
    const work = deferred();
    manager.monitor.addEventListener('dragmove', () => work.promise);
    manager.actions.move({to: {x: 250, y: 50}});
    await flush();
    expect(manager.dragOperation.position.current).toEqual({x: 250, y: 50});
    manager.actions.move({to: {x: 450, y: 50}});
    await flush();
    expect(manager.dragOperation.position.current).toEqual({x: 450, y: 50});
    work.resolve();
    await flush();
    expect(manager.dragOperation.position.current).toEqual({x: 450, y: 50});
    expect(manager.dragOperation.targetIdentifier).toBe('C');
  });

  for (const first of ['move', 'placement']) {
    it(`rechecks geometry changed by an overlapping pointer handler when ${first} finishes first`, async () => {
      const {manager, ends} = await setup();
      const {actions, registry, monitor} = manager;
      const movement = deferred();
      const placement = deferred();
      const layout = deferred();
      const targets: string[] = [];
      monitor.addEventListener('dragmove', async () => {
        await layout.promise;
        registry.droppables.get('B')!.shape = new Rectangle(400, 0, 100, 100);
        registry.droppables.get('C')!.shape = new Rectangle(200, 0, 100, 100);
        await movement.promise;
      });
      monitor.addEventListener('dragover', ({operation}) => {
        targets.push(String(operation.target?.id));
        if (operation.target?.id === 'B') return placement.promise;
      });
      actions.move({to: {x: 250, y: 50}});
      actions.stop();
      await flush();
      expect(targets).toEqual(['B']);
      layout.resolve();
      await flush();
      (first === 'move' ? movement : placement).resolve();
      await flush();
      expect(ends).toHaveLength(0);
      movement.resolve();
      placement.resolve();
      await flush();
      expect(targets).toEqual(['B', 'C']);
      expect(ends.map((end) => end.operation.target?.id)).toEqual(['C']);
    });
  }

  it('retains an explicit sortable self-target when the pointer handler finishes', async () => {
    const {manager, ends} = await setup();
    const {actions, monitor, registry} = manager;
    const movement = deferred();
    const placement = deferred();
    new Droppable(
      {id: 'source', register: false, collisionDetector: () => null},
      manager
    ).register();
    monitor.addEventListener('dragmove', async () => {
      await movement.promise;
      registry.droppables.get('B')!.shape = new Rectangle(400, 0, 100, 100);
      registry.droppables.get('C')!.shape = new Rectangle(200, 0, 100, 100);
    });
    monitor.addEventListener('dragover', async ({operation}) => {
      if (operation.target?.id === 'B') {
        await actions.setDropTarget('source');
        await placement.promise;
      }
    });
    actions.move({to: {x: 250, y: 50}});
    actions.stop();
    await flush();
    movement.resolve();
    await flush();
    placement.resolve();
    await flush();
    expect(ends.map((end) => end.operation.target?.id)).toEqual(['source']);
  });

  it('publishes and applies collisions throughout overlapping absolute move handlers', async () => {
    const {manager, ends} = await setup();
    const work = Array.from({length: 6}, deferred);
    const published: (string | number | undefined)[] = [];
    let moves = 0;
    manager.monitor.addEventListener('dragmove', () => work[moves++].promise);
    manager.monitor.addEventListener('collision', ({collisions}) => {
      published.push(collisions[0]?.id);
    });

    for (let index = 0; index < work.length; index++) {
      const target = index % 2 ? 'C' : 'B';
      manager.actions.move({to: {x: index % 2 ? 450 : 250, y: 50}});
      await flush();
      expect(manager.collisionObserver.collisions[0]?.id).toBe(target);
      expect(published.at(-1)).toBe(target);
      expect(manager.dragOperation.targetIdentifier).toBe(target);

      // At least one listener remains pending continuously, as when input
      // arrives more often than an asynchronous listener finishes.
      if (index > 0) {
        work[index - 1].resolve();
        await flush();
      }
    }

    manager.actions.stop();
    await flush();
    expect(ends).toHaveLength(0);
    work.at(-1)!.resolve();
    await flush();
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.target?.id).toBe('C');
  });

  it('drains every accepted absolute move before drop without blocking newer targets', async () => {
    const {manager, ends} = await setup();
    const first = deferred();
    const second = deferred();
    let moves = 0;
    manager.monitor.addEventListener('dragmove', () =>
      moves++ ? second.promise : first.promise
    );

    manager.actions.move({to: {x: 250, y: 50}});
    await flush();
    expect(manager.dragOperation.targetIdentifier).toBe('B');
    manager.actions.move({to: {x: 450, y: 50}});
    await flush();
    expect(manager.dragOperation.targetIdentifier).toBe('C');
    manager.actions.stop();
    manager.actions.move({to: {x: 50, y: 50}});
    second.resolve();
    await flush();
    expect(ends).toHaveLength(0);
    expect(moves).toBe(2);
    expect(manager.dragOperation.position.current).toEqual({x: 450, y: 50});

    first.resolve();
    await flush();
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.target?.id).toBe('C');
    expect(ends[0].operation.position.current).toEqual({x: 450, y: 50});
  });

  it('cancels a normal drop without draining overlapping absolute move handlers', async () => {
    const {manager, ends} = await setup();
    const work = [deferred(), deferred()];
    let moves = 0;
    manager.monitor.addEventListener('dragmove', () => work[moves++].promise);
    manager.actions.move({to: {x: 250, y: 50}});
    await flush();
    manager.actions.move({to: {x: 450, y: 50}});
    await flush();
    manager.actions.stop();
    expect(ends).toHaveLength(0);

    manager.actions.stop({canceled: true});
    expect(ends).toHaveLength(1);
    expect(ends[0].canceled).toBe(true);
    expect(ends[0].operation.target?.id).toBe('C');
    work.forEach((entry) => entry.resolve());
    await flush();
    expect(ends).toHaveLength(1);
    expect(manager.dragOperation.status.idle).toBe(true);
  });

  it('preserves synchronous move errors without abandoning earlier returned work', async () => {
    const {manager, ends} = await setup();
    const work = deferred();
    manager.monitor.addEventListener('dragmove', () => work.promise);
    manager.monitor.addEventListener('dragmove', () => {
      throw new Error('move');
    });
    expect(() => manager.actions.move({to: {x: 250, y: 50}})).toThrow('move');
    manager.actions.stop();
    await flush();
    expect(ends).toHaveLength(0);
    work.resolve();
    await flush();
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.position.current).toEqual({x: 50, y: 50});
  });

  it('waits for every returned handler while retaining the latest pointer input', async () => {
    const {manager} = await setup();
    const first = deferred();
    const second = deferred();
    manager.monitor.addEventListener('dragover', (event) => {
      if (event.operation.target?.id === 'B') return first.promise;
    });
    manager.monitor.addEventListener('dragover', (event) => {
      if (event.operation.target?.id === 'B') return second.promise;
    });
    let finished = false;
    const action = manager.actions.setDropTarget('B').then(() => {
      finished = true;
    });
    manager.actions.move({to: {x: 450, y: 50}});
    await flush();
    expect(manager.dragOperation.position.current).toEqual({x: 450, y: 50});
    expect(manager.collisionObserver.computeCollisions()[0]?.id).toBe('C');
    expect(manager.dragOperation.targetIdentifier).toBe('B');
    expect(manager.collisionObserver.disabled).toBe(false);
    first.resolve();
    await flush();
    expect(finished).toBe(false);
    expect(manager.dragOperation.targetIdentifier).toBe('B');
    second.resolve();
    await action;
    await flush();
    expect(manager.dragOperation.targetIdentifier).toBe('C');
  });

  it('allows a handler to await its nested target action without waiting on itself', async () => {
    const {manager} = await setup();
    const child = deferred();
    const order: string[] = [];
    manager.monitor.addEventListener('dragover', async (event) => {
      if (event.operation.target?.id === 'B') {
        order.push('parent');
        await manager.actions.setDropTarget('C');
        order.push('parent finished');
      } else if (event.operation.target?.id === 'C') {
        order.push('child');
        await child.promise;
        order.push('child finished');
      }
    });
    const action = manager.actions.setDropTarget('B');
    await flush();
    expect(order).toEqual(['parent', 'child']);
    child.resolve();
    await action;
    expect(order).toEqual([
      'parent',
      'child',
      'child finished',
      'parent finished',
    ]);
  });

  it('does not attach a same-target acknowledgment to its own pending action', async () => {
    const {manager} = await setup();
    manager.monitor.addEventListener('dragover', async (event) => {
      await manager.actions.setDropTarget(event.operation.target?.id);
    });
    await manager.actions.setDropTarget('B');
    expect(manager.dragOperation.targetIdentifier).toBe('B');
  });

  it('finishes an accepted input handler before drop and rejects new movement', async () => {
    const {manager, ends} = await setup();
    const input = deferred();
    manager.monitor.addEventListener('dragmove', async (event) => {
      event.preventDefault();
      await input.promise;
      manager.dragOperation.position.current = {x: 450, y: 50};
    });
    manager.actions.move({by: {x: 10, y: 0}});
    manager.actions.stop();
    await flush();
    expect(ends).toHaveLength(0);
    manager.actions.move({to: {x: 250, y: 50}});
    input.resolve();
    await flush();
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.position.current).toEqual({x: 450, y: 50});
    expect(ends[0].operation.target?.id).toBe('C');
  });

  it('cancels immediately and ignores old default movement during a later drag', async () => {
    const {manager, ends, start} = await setup();
    const old = deferred();
    const unsubscribe = manager.monitor.addEventListener(
      'dragmove',
      () => old.promise
    );
    manager.actions.move({to: {x: 450, y: 50}});
    manager.actions.stop({canceled: true});
    expect(ends).toHaveLength(1);
    expect(ends[0].canceled).toBe(true);
    unsubscribe();
    await flush();
    await start();
    const current = deferred();
    manager.monitor.addEventListener('dragmove', () => current.promise);
    manager.actions.move({to: {x: 250, y: 50}});
    manager.actions.stop();
    old.resolve();
    await flush();
    expect(manager.dragOperation.position.current).toEqual({x: 250, y: 50});
    expect(manager.dragOperation.targetIdentifier).toBe('B');
    expect(ends).toHaveLength(1);
    current.resolve();
    await flush();
    expect(ends).toHaveLength(2);
    expect(ends[1].operation.target?.id).toBe('B');
  });

  for (const synchronous of [false, true]) {
    it(`retains sibling work after a ${synchronous ? 'thrown' : 'rejected'} handler failure`, async () => {
      const {manager, ends} = await setup();
      const sibling = deferred();
      const failed = deferred();
      manager.monitor.addEventListener('dragover', () => sibling.promise);
      manager.monitor.addEventListener('dragover', () => {
        if (synchronous) throw new Error('handler');
        return failed.promise;
      });
      let error: unknown;
      const action = manager.actions.setDropTarget('B').catch((value) => {
        error = value;
      });
      manager.actions.stop();
      if (!synchronous) failed.reject(new Error('handler'));
      await flush();
      expect(error).toBeUndefined();
      expect(ends).toHaveLength(0);
      sibling.resolve();
      await action;
      await flush();
      expect(error).toEqual(new Error('handler'));
      expect(ends).toHaveLength(1);
    });
  }

  it('does not leave a failed asynchronous move pending', async () => {
    const {manager, ends} = await setup();
    const input = deferred();
    manager.monitor.addEventListener('dragmove', (event) => {
      event.preventDefault();
      return input.promise;
    });
    manager.actions.move({to: {x: 250, y: 50}});
    manager.actions.stop();
    input.reject(new Error('move'));
    await flush();
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.target?.id).toBe('A');
    expect(ends[0].operation.position.current).toEqual({x: 50, y: 50});
  });

  it('finishes a render started by a failing handler before reporting its error', async () => {
    const {manager} = await setup();
    const handler = deferred();
    const render = deferred();
    manager.monitor.addEventListener('dragover', async () => {
      await handler.promise;
      manager.renderer = {rendering: render.promise};
      throw new Error('handler');
    });
    let finished = false;
    const action = manager.actions.setDropTarget('B').catch(() => {
      finished = true;
    });
    handler.resolve();
    await flush();
    expect(finished).toBe(false);
    render.resolve();
    await action;
    expect(finished).toBe(true);
  });

  it('waits for a render that replaces a synchronous dragover commit', async () => {
    const {manager, ends} = await setup();
    manager.collisionObserver.disable();
    const first = deferred();
    const replacement = deferred();
    manager.monitor.addEventListener('dragover', () => {
      manager.renderer = {rendering: first.promise};
    });
    let complete = false;
    const action = manager.actions.setDropTarget('B').then(() => {
      complete = true;
    });
    manager.actions.stop();
    manager.renderer = {rendering: replacement.promise};
    first.resolve();
    await flush();
    expect(complete).toBe(false);
    expect(ends).toHaveLength(0);

    replacement.resolve();
    await action;
    await flush();
    expect(complete).toBe(true);
    expect(ends).toHaveLength(1);
    expect(ends[0].operation.target?.id).toBe('B');
  });

  it('reads rendering again after returned target work finishes', async () => {
    const {manager} = await setup();
    manager.collisionObserver.disable();
    const work = deferred();
    let renders = 0;
    manager.renderer = {
      get rendering() {
        renders++;
        return Promise.resolve();
      },
    };
    manager.monitor.addEventListener('dragover', () => work.promise);
    const action = manager.actions.setDropTarget('B');
    await flush();
    expect(renders).toBe(1);
    work.resolve();
    await action;
    expect(renders).toBe(2);
  });

  it('preserves public disabling after handler completion', async () => {
    const {manager} = await setup();
    const placement = deferred();
    manager.monitor.addEventListener('dragover', (event) => {
      if (event.operation.target?.id === 'B') return placement.promise;
    });
    const action = manager.actions.setDropTarget('B');
    manager.actions.move({to: {x: 450, y: 50}});
    manager.collisionObserver.disable();
    placement.resolve();
    await action;
    await flush();
    expect(manager.collisionObserver.disabled).toBe(true);
    expect(manager.dragOperation.targetIdentifier).toBe('B');
    manager.collisionObserver.enable();
    await flush();
    expect(manager.dragOperation.targetIdentifier).toBe('C');
  });

  it('does not wait for unrelated event dispatches or a different manager', async () => {
    const first = await setup();
    const second = await setup();
    const work = deferred();
    first.manager.monitor.addEventListener('dragover', () => work.promise);
    const action = first.manager.actions.setDropTarget('B');
    second.manager.monitor.addEventListener('dragstart', () => work.promise);
    second.manager.monitor.dispatch('dragstart', {
      cancelable: false,
      operation: second.manager.dragOperation.snapshot(),
    });
    second.manager.actions.move({to: {x: 250, y: 50}});
    second.manager.actions.stop();
    await flush();
    expect(second.ends).toHaveLength(1);
    expect(second.ends[0].operation.target?.id).toBe('B');
    work.resolve();
    await action;
  });
});
