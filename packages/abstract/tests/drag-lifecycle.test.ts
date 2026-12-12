import {afterEach, describe, expect, it} from 'bun:test';
import {
  ActivationController,
  DragDropManager,
  Draggable,
  type DragEndEvent,
} from '@dnd-kit/abstract';
import {effect} from '@dnd-kit/state';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return {promise, resolve};
}

// Drain microtasks, including action completion and both renderer commits.
async function flush() {
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

const managers: DragDropManager<any, any>[] = [];
afterEach(async () => {
  for (const manager of managers.splice(0)) manager.destroy();
  await flush();
});

function setup() {
  const manager = new DragDropManager();
  managers.push(manager);
  for (const id of ['A', 'B']) {
    new Draggable({id, register: false}, manager).register();
  }
  const {actions, monitor, dragOperation: operation} = manager;
  const events: string[] = [];
  const ends: DragEndEvent[] = [];
  monitor.addEventListener('dragstart', () => events.push('start'));
  monitor.addEventListener('dragover', () => events.push('over'));
  monitor.addEventListener('dragend', (event) => {
    events.push('end');
    ends.push(event);
  });
  const start = (source = 'A') =>
    actions.start({source, coordinates: {x: 0, y: 0}});
  return {manager, actions, operation, monitor, events, ends, start};
}

describe('Drag lifecycle', () => {
  it('rejects competing starts before changing the owner', async () => {
    const {operation, start, monitor} = setup();
    monitor.addEventListener('beforedragstart', () => {
      expect(() => start('B')).toThrow('active');
    });
    const controller = start();
    await flush();
    expect(() => start('B')).toThrow('active');
    expect(operation.source?.id).toBe('A');
    expect(operation.controller).toBe(controller);
  });

  it('does not use the previous drag as a fallback for an unknown source', async () => {
    const {actions, operation, start} = setup();
    start();
    await flush();
    actions.stop();
    await flush();
    expect(() => start('missing')).toThrow('without a drag source');
    expect(operation.status.idle).toBe(true);
    expect(start('B').signal.aborted).toBe(false);
  });

  for (const action of ['stop', 'abort', 'prevent', 'destroy'] as const) {
    it(`rolls back ${action} during beforedragstart without emitting a late start`, async () => {
      const {manager, actions, monitor, operation, events, start} = setup();
      monitor.addEventListener('beforedragstart', (event) => {
        if (action === 'stop') actions.stop({canceled: true});
        if (action === 'abort') operation.controller!.abort();
        if (action === 'prevent') event.preventDefault();
        if (action === 'destroy') manager.destroy();
      });
      const controller = start();
      await flush();
      expect(controller.signal.aborted).toBe(true);
      expect(events).toEqual([]);
      expect(operation.status.idle).toBe(true);
      expect(operation.controller).toBeUndefined();
    });
  }

  it('handles cancellation synchronously triggered by the initializing status', async () => {
    const {actions, start, events, operation, ends} = setup();
    const dispose = effect(() => {
      if (operation.status.initializing) actions.stop({canceled: true});
    });
    try {
      expect(start().signal.aborted).toBe(true);
      await flush();
      expect(events).toEqual(['end']);
      expect(ends[0].canceled).toBe(true);
      expect(operation.status.idle).toBe(true);
    } finally {
      dispose();
    }
  });

  it('ignores a late initial render while a new drag is initializing', async () => {
    const {manager, operation, start, events} = setup();
    const first = deferred();
    const second = deferred();
    manager.renderer = {rendering: first.promise};
    const old = start();
    manager.renderer = {rendering: Promise.resolve()};
    old.abort();
    await flush();
    manager.renderer = {rendering: second.promise};
    const current = start('B');
    first.resolve();
    await flush();
    expect(operation.status.initializing).toBe(true);
    expect(operation.controller).toBe(current);
    expect(events).toEqual(['end']);
    second.resolve();
    await flush();
    expect(events).toEqual(['end', 'start']);
  });

  it('cancels a rejected initial render and admits another drag', async () => {
    const {manager, start, operation, events, ends} = setup();
    manager.renderer = {rendering: Promise.reject(new Error('render'))};
    const controller = start();
    await flush();
    expect(controller.signal.aborted).toBe(true);
    expect(operation.status.idle).toBe(true);
    expect(events).toEqual(['end']);
    expect(ends[0].canceled).toBe(true);
    manager.renderer = {rendering: Promise.resolve()};
    start('B');
    await flush();
    expect(operation.status.dragging).toBe(true);
  });

  for (const name of ['beforedragstart', 'dragend'] as const) {
    it(`releases ownership before propagating a thrown ${name}`, async () => {
      const {actions, monitor, operation, start} = setup();
      const unsubscribe = monitor.addEventListener(name, () => {
        throw new Error(name);
      });
      if (name === 'dragend') {
        start();
        await flush();
        expect(() => actions.stop()).toThrow(name);
      } else {
        expect(() => start()).toThrow(name);
      }
      expect(operation.status.idle).toBe(true);
      unsubscribe();
      expect(start('B').signal.aborted).toBe(false);
    });
  }

  it('cancels a draining drop exactly once on external abort', async () => {
    const {actions, monitor, ends, start, operation} = setup();
    const work = deferred();
    const controller = start();
    await flush();
    monitor.addEventListener('dragmove', () => work.promise);
    monitor.addEventListener('dragend', () => actions.stop({canceled: true}));
    actions.move({to: {x: 10, y: 5}});
    actions.stop();
    expect(ends).toHaveLength(0);
    controller.abort();
    expect(ends).toHaveLength(1);
    expect(ends[0].canceled).toBe(true);
    work.resolve();
    await flush();
    expect(ends).toHaveLength(1);
    expect(operation.status.idle).toBe(true);
  });

  for (const abort of [false, true]) {
    it(`keeps suspended drops terminal until ${abort ? 'any abort' : 'all resumes'}`, async () => {
      const {actions, monitor, operation, start, events} = setup();
      const holds: ReturnType<DragEndEvent['suspend']>[] = [];
      for (let i = 0; i < 2; i++) {
        monitor.addEventListener('dragend', (event) =>
          holds.push(event.suspend())
        );
      }
      start();
      await flush();
      actions.stop();
      await actions.setDropTarget('late');
      actions.move({to: {x: 20, y: 20}});
      expect(events).toEqual(['start', 'end']);
      expect(operation.targetIdentifier).toBeNull();
      if (abort) {
        holds[0].abort();
      } else {
        holds[1].resume();
        await flush();
        expect(operation.status.idle).toBe(false);
        holds[0].resume();
      }
      await flush();
      expect(operation.status.idle).toBe(true);
      holds[1].resume();
    });
  }

  it('discards default movement when the source changes before the write', async () => {
    const {actions, start, operation} = setup();
    start();
    await flush();
    actions.move({to: {x: 10, y: 20}});
    actions.setDragSource('B');
    await flush();
    expect(operation.position.current).toEqual({x: 0, y: 0});
  });

  for (const relative of [false, true]) {
    it(`keeps newer nested input ahead of a stale ${relative ? 'relative' : 'absolute'} write`, async () => {
      const {actions, start, monitor, ends} = setup();
      start();
      await flush();
      const remove = monitor.addEventListener('dragmove', () => {
        remove();
        actions.move({to: {x: 20, y: 30}});
      });
      const point = {x: 5, y: 5};
      actions.move(relative ? {by: point} : {to: point});
      actions.stop();
      await flush();
      expect(ends[0].operation.position.current).toEqual({x: 20, y: 30});
    });
  }

  for (const prevent of [false, true]) {
    it(`${prevent ? 'dispatches' : 'skips'} an older queued move after a ${prevent ? 'prevented' : 'committed'} absolute move`, async () => {
      const {actions, start, monitor, ends} = setup();
      const first = deferred();
      const delivered: number[] = [];
      monitor.addEventListener('dragmove', (event) => {
        if (event.to) {
          if (prevent) event.preventDefault();
          return;
        }

        delivered.push(event.by!.x);
        if (event.by!.x === 1) return first.promise;
      });

      start();
      await flush();
      actions.move({by: {x: 1, y: 0}});
      actions.move({by: {x: 2, y: 0}});
      actions.move({to: {x: 30, y: 0}});
      actions.move({by: {x: 4, y: 0}});
      actions.stop();
      await flush();
      expect(delivered).toEqual([1]);
      first.resolve();
      await flush();
      expect(delivered).toEqual(prevent ? [1, 2, 4] : [1, 4]);
      expect(ends).toHaveLength(1);
      expect(ends[0].operation.position.current.x).toBe(prevent ? 7 : 34);
    });
  }

  it('applies a nested relative move to the outer absolute position', async () => {
    const {actions, start, monitor, ends} = setup();
    start();
    await flush();
    const remove = monitor.addEventListener('dragmove', () => {
      remove();
      actions.move({by: {x: 3, y: 5}});
    });
    actions.move({to: {x: 10, y: 15}});
    actions.stop();
    await flush();
    expect(ends[0].operation.position.current).toEqual({x: 13, y: 20});
  });

  it('releases a suspended drop on destruction even if no listener resumes', async () => {
    const {manager, actions, start, monitor, operation} = setup();
    let hold!: ReturnType<DragEndEvent['suspend']>;
    monitor.addEventListener('dragend', (event) => {
      hold = event.suspend();
    });
    start();
    await flush();
    actions.stop();
    manager.destroy();
    expect(operation.status.idle).toBe(true);
    hold.resume();
    await flush();
    expect(operation.status.idle).toBe(true);
  });

  it('never reactivates a canceled sensor from delayed input', () => {
    const controller = new ActivationController(undefined, () => {
      throw new Error('late activation');
    });
    controller.abort();
    controller.activate(new Event('pointerdown'));
    controller.onEvent(new Event('pointermove'));
    expect(controller.activated).toBe(false);
  });
});

// Mirror Movement.tla with real monitor dispatch and microtasks. Two relative
// moves followed by an absolute move used to end at 31 instead of 30 when
// the second relative command waited for the first handler.
it('matches serial position for all 64 three-command inputs and prevention choices', async () => {
  for (let relative = 0; relative < 8; relative++) {
    for (let prevented = 0; prevented < 8; prevented++) {
      const {actions, monitor, ends, start} = setup();
      const work = deferred();
      monitor.addEventListener('dragmove', (event) => {
        const bit = Number(event.nativeEvent!.type);
        if (bit & prevented) event.preventDefault();
        return work.promise;
      });
      start();
      await flush();
      let x = 0;
      for (let i = 0; i < 3; i++) {
        const bit = 1 << i;
        const event = new Event(String(bit));
        const to = {x: (i + 1) * 10, y: 0};
        if (bit & relative) actions.move({event, by: {x: 1, y: 0}});
        else actions.move({event, to});
        if (!(bit & prevented)) x = bit & relative ? x + 1 : to.x;
      }
      actions.stop();
      await flush();
      expect(ends).toHaveLength(0);
      work.resolve();
      await flush();
      await flush();
      expect(ends).toHaveLength(1);
      expect(ends[0].operation.position.current.x).toBe(x);
    }
  }
});
