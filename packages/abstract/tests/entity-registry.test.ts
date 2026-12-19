import {describe, expect, it} from 'bun:test';
import {effect} from '@dnd-kit/state';
import {DragDropManager, Draggable} from '@dnd-kit/abstract';

function createDraggables(manager: DragDropManager, count: number) {
  return Array.from(
    {length: count},
    (_, index) => new Draggable({id: `item-${index}`, register: false}, manager)
  );
}

function createCountedDraggable(
  manager: DragDropManager,
  id: string,
  counter: {active: number}
) {
  return new Draggable(
    {
      id,
      register: false,
      effects: () => [
        () => {
          counter.active++;

          return () => {
            counter.active--;
          };
        },
      ],
    },
    manager
  );
}

function cpuTimeToMountAndUnmount(count: number) {
  const manager = new DragDropManager();
  const registry = manager.registry.draggables;
  const draggables = createDraggables(manager, count);
  const start = process.cpuUsage();

  for (const draggable of draggables)
    registry.register(draggable.id, draggable);
  for (const draggable of draggables)
    registry.unregister(draggable.id, draggable);

  const {user, system} = process.cpuUsage(start);
  manager.destroy();

  return user + system;
}

function fastest(count: number) {
  return Math.min(
    ...Array.from({length: 7}, () => cpuTimeToMountAndUnmount(count))
  );
}

describe('EntityRegistry', () => {
  it('registers and unregisters entities in time linear in their number', () => {
    fastest(1000);

    const ratio = fastest(8000) / fastest(1000);

    expect(ratio).toBeLessThan(24);
  });

  it('notifies readers when entities are registered and unregistered', () => {
    const manager = new DragDropManager();
    const registry = manager.registry.draggables;
    const [first, second] = createDraggables(manager, 2);
    const sizes: number[] = [];

    const dispose = effect(() => {
      sizes.push(Array.from(registry.value).length);
    });

    registry.register(first.id, first);
    registry.register(second.id, second);
    registry.unregister(first.id, first);

    expect(sizes).toEqual([0, 1, 2, 1]);
    expect(registry.has(first.id)).toBe(false);
    expect(registry.get(second.id)).toBe(second);

    dispose();
    manager.destroy();
  });

  it('removes the stale key when an entity is registered under a new id', () => {
    const manager = new DragDropManager();
    const registry = manager.registry.draggables;
    const [draggable] = createDraggables(manager, 1);

    registry.register('old', draggable);
    registry.register('new', draggable);

    expect(registry.has('old')).toBe(false);
    expect(registry.get('new')).toBe(draggable);
    expect(Array.from(registry)).toEqual([draggable]);

    manager.destroy();
  });

  it('keeps one set of effects when a registered entity changes id', async () => {
    const manager = new DragDropManager();
    const registry = manager.registry.draggables;
    const counter = {active: 0};
    const draggable = createCountedDraggable(manager, 'old', counter);
    const cleanup = draggable.register()!;

    draggable.id = 'new';
    await Promise.resolve();

    expect(registry.get('new')).toBe(draggable);
    expect(counter.active).toBe(1);

    // Adapters call the cleanup returned by register() on unmount
    cleanup();

    expect(registry.has('new')).toBe(false);
    expect(counter.active).toBe(0);

    manager.destroy();
  });

  it('keeps one set of effects per entity when two entities swap ids', async () => {
    const manager = new DragDropManager();
    const registry = manager.registry.draggables;
    const first = {active: 0};
    const second = {active: 0};
    const a = createCountedDraggable(manager, 'a', first);
    const b = createCountedDraggable(manager, 'b', second);

    a.register();
    b.register();

    a.id = 'b';
    b.id = 'a';
    await Promise.resolve();

    expect(registry.get('b')).toBe(a);
    expect(registry.get('a')).toBe(b);
    expect([first.active, second.active]).toEqual([1, 1]);

    a.unregister();
    b.unregister();

    expect(Array.from(registry)).toEqual([]);
    expect([first.active, second.active]).toEqual([0, 0]);

    manager.destroy();
  });
});
