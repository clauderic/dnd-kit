import {expect, test} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import type {DragDropManager} from '../../../packages/dom/src/core/index.ts';

declare global {
  interface Window {
    sensorFixture: typeof import('../../../packages/dom/src/core/index.ts');
    sensorManager: DragDropManager;
    sendPointer(type: string, x: number, foreign?: boolean): boolean;
  }
}

let fixture: string;
test.beforeAll(async () => {
  const source = (path: string) =>
    fileURLToPath(
      new URL(`../../../packages/${path}/index.ts`, import.meta.url)
    );
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    resolve: {
      alias: {
        '@dnd-kit/abstract': source('abstract/src/core'),
        '@dnd-kit/dom/utilities': source('dom/src/utilities'),
      },
    },
    build: {
      write: false,
      lib: {
        entry: source('dom/src/core'),
        name: 'sensorFixture',
        formats: ['iife'],
      },
    },
  });
  const bundle = Array.isArray(result) ? result[0] : result;
  if (!('output' in bundle)) throw new Error('Expected a fixture bundle');
  const chunk = bundle.output.find((output) => output.type === 'chunk');
  if (!chunk) throw new Error('Missing fixture bundle');
  fixture = chunk.code;
});

test.beforeEach(async ({page}) => {
  await page.setContent(
    '<!doctype html><div tabindex="0" style="width:100px;height:100px"></div>'
  );
  await page.addScriptTag({content: fixture});
  await page.evaluate(() => {
    const {DragDropManager, Draggable} = window.sensorFixture;
    const manager = new DragDropManager({plugins: []});
    const element = document.querySelector('div')!;
    const source = new Draggable(
      {id: 'card', element, handle: element},
      manager
    );
    source.register();
    window.sensorManager = manager;
    window.sendPointer = (type, clientX, foreign = false) => {
      const {pointerId, pointerType} = manager.dragOperation
        .activatorEvent as PointerEvent;
      return document.body.dispatchEvent(
        new PointerEvent(type, {
          pointerId: foreign ? pointerId + 1 : pointerId,
          pointerType,
          clientX,
          clientY: 20,
          buttons: type === 'pointermove' ? 1 : 0,
          bubbles: true,
          cancelable: true,
          isPrimary: !foreign,
        })
      );
    };
  });
});

test.afterEach(async ({page}) => {
  await page.evaluate(() => window.sensorManager?.destroy());
});

test('keeps styles in sync when the source moves between shadow roots', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const {
      sensorManager: manager,
      sensorFixture: {StyleInjector},
    } = window;
    const styles = manager.registry.plugins.get(StyleInjector)!;
    const unregister = styles.register(':host { color: red; }');
    const host = document.createElement('section');
    const extra = document.createElement('section');
    document.body.append(host, extra);
    const root = host.attachShadow({mode: 'open'});
    const other = extra.attachShadow({mode: 'open'});
    const source = manager.registry.draggables.get('card')!;
    manager.actions.start({source, coordinates: {x: 10, y: 10}});
    await new Promise(requestAnimationFrame);
    source.element = root.appendChild(document.createElement('button'));
    const [sheet] = root.adoptedStyleSheets;
    source.element = root.appendChild(document.createElement('button'));
    const retained = !!sheet && sheet === root.adoptedStyleSheets[0];
    const remove = styles.addRoot(other);
    const added = other.adoptedStyleSheets.length;
    remove();
    const removed = other.adoptedStyleSheets.length;
    manager.actions.stop({canceled: true});
    await new Promise(requestAnimationFrame);
    unregister();
    return {
      retained,
      added,
      removed,
      remaining: root.adoptedStyleSheets.length,
    };
  });
  expect(result).toEqual({retained: true, added: 1, removed: 0, remaining: 0});
});

for (const timing of ['before', 'after'] as const) {
  test(`pointerup ${timing} the frame delivers the last queued move once`, async ({
    page,
  }) => {
    await page.mouse.move(20, 20);
    await page.mouse.down();
    const result = await page.evaluate(async (timing) => {
      const {sensorManager: manager, sendPointer} = window;
      const moves: number[] = [];
      const ends: {x: number; canceled: boolean}[] = [];
      manager.monitor.addEventListener('dragmove', ({to}) => moves.push(to!.x));
      manager.monitor.addEventListener('dragend', ({operation, canceled}) =>
        ends.push({x: operation.position.current.x, canceled})
      );
      // Keep the two moves and early release in the same browser turn.
      sendPointer('pointermove', 40);
      sendPointer('pointermove', 70);
      sendPointer('pointermove', 90, true);
      const foreignIgnored = sendPointer('pointerup', 90, true);
      if (timing === 'after') await new Promise(requestAnimationFrame);
      sendPointer('pointerup', 70);
      await new Promise(requestAnimationFrame);
      return {
        moves,
        ends,
        foreignIgnored,
        idle: manager.dragOperation.status.idle,
      };
    }, timing);
    await page.mouse.up();
    expect(result).toEqual({
      moves: [70],
      ends: [{x: 70, canceled: false}],
      foreignIgnored: true,
      idle: true,
    });
  });
}

test('pointercancel discards a move still waiting for the next frame', async ({
  page,
}) => {
  await page.mouse.move(20, 20);
  await page.mouse.down();
  const result = await page.evaluate(async () => {
    const {sensorManager: manager, sendPointer} = window;
    const events: string[] = [];
    manager.monitor.addEventListener('dragmove', () => events.push('move'));
    manager.monitor.addEventListener('dragend', ({canceled}) =>
      events.push(canceled ? 'cancel' : 'drop')
    );
    sendPointer('pointermove', 70);
    sendPointer('pointercancel', 70, true);
    const stillDragging = !manager.dragOperation.controller!.signal.aborted;
    sendPointer('pointercancel', 70);
    await new Promise(requestAnimationFrame);
    return {events, stillDragging, idle: manager.dragOperation.status.idle};
  });
  await page.mouse.up();
  expect(result).toEqual({events: ['cancel'], stillDragging: true, idle: true});
});

test('stopped pointercancel bubbling cannot block the next pointer', async ({
  page,
}) => {
  await page.evaluate(() => {
    const element = document.querySelector('div')!;
    const touch = (type: string, clientX: number) =>
      element.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 42,
          pointerType: 'touch',
          isPrimary: true,
          clientX,
          clientY: 20,
          bubbles: true,
        })
      );
    element.addEventListener('pointercancel', (event) =>
      event.stopPropagation()
    );
    touch('pointerdown', 20);
    touch('pointermove', 50); // Cross the delay tolerance before cancellation.
    touch('pointercancel', 50);
  });
  await page.mouse.move(20, 20);
  await page.mouse.down();
  expect(
    await page.evaluate(
      () => window.sensorManager.dragOperation.status.dragging
    )
  ).toBe(true);
  await page.mouse.up();
});

test('pointerup completes even if the final move listener throws', async ({
  page,
}) => {
  await page.mouse.move(20, 20);
  await page.mouse.down();
  const result = await page.evaluate(async () => {
    const {sensorManager: manager, sendPointer} = window;
    let error: string | undefined;
    window.addEventListener(
      'error',
      (event) => {
        error = event.error.message;
        event.preventDefault();
      },
      {once: true}
    );
    manager.monitor.addEventListener('dragmove', () => {
      throw new Error('move failed');
    });
    sendPointer('pointermove', 70);
    sendPointer('pointerup', 70);
    await new Promise(requestAnimationFrame);
    return {error, idle: manager.dragOperation.status.idle};
  });
  await page.mouse.up();
  expect(result).toEqual({error: 'move failed', idle: true});
});

for (const scenario of [
  'prevented pointer',
  'aborted pointer',
  'aborted keyboard',
] as const) {
  test(`${scenario} activation cannot stop the next drag`, async ({page}) => {
    const prevented = scenario === 'prevented pointer';
    if (prevented) {
      await page.evaluate(() => {
        const unsubscribe = window.sensorManager.monitor.addEventListener(
          'beforedragstart',
          (event) => {
            unsubscribe();
            event.preventDefault();
          }
        );
      });
    }
    if (scenario === 'aborted keyboard') {
      await page.locator('div').press('Space');
    } else {
      await page.mouse.move(20, 20);
      await page.mouse.down();
    }
    const status = await page.evaluate(async () => {
      const operation = window.sensorManager.dragOperation;
      const started = operation.status.dragging;
      operation.controller?.abort();
      await new Promise(requestAnimationFrame);
      return {started, idle: operation.status.idle};
    });
    expect(status).toEqual({started: !prevented, idle: true});
    await page.evaluate(() => {
      window.sensorManager.actions.start({
        source: 'card',
        coordinates: {x: 30, y: 30},
      });
    });
    if (scenario === 'aborted keyboard') await page.keyboard.press('Escape');
    else await page.mouse.up();
    expect(
      await page.evaluate(
        () => window.sensorManager.dragOperation.status.dragging
      )
    ).toBe(true);
  });
}

for (const phase of ['beforedragstart', 'dragstart', 'pending'] as const) {
  test(`aborting a pointer activation during ${phase} cancels only its own drag`, async ({
    page,
  }) => {
    await page.evaluate((phase) => {
      const {Draggable, PointerSensor, PointerActivationConstraints} =
        window.sensorFixture;
      const manager = window.sensorManager;
      class AbortablePointer extends PointerSensor {
        abortActivation() {
          this.controller!.abort();
        }
      }
      const element = document.createElement('button');
      element.textContent = 'Drag';
      document.body.append(element);
      const source = new Draggable(
        {id: 'custom', element, handle: element, sensors: [AbortablePointer]},
        manager
      );
      source.register();
      const sensor = manager.registry.sensors.get(AbortablePointer)!;
      if (phase === 'pending') {
        sensor.options = {
          activationConstraints: [
            new PointerActivationConstraints.Distance({value: 100}),
          ],
        };
      }
      manager.monitor.addEventListener(
        phase === 'pending' ? 'dragstart' : phase,
        () => sensor.abortActivation()
      );
    }, phase);

    await page.locator('button').hover();
    await page.mouse.down();
    const result = await page.evaluate(async (pending) => {
      const {sensorManager: manager} = window;
      if (pending) {
        manager.actions.start({source: 'card', coordinates: {x: 0, y: 0}});
      }
      await new Promise(requestAnimationFrame);
      return manager.dragOperation.status.current;
    }, phase === 'pending');
    await page.mouse.up();
    expect(result).toBe(phase === 'pending' ? 'dragging' : 'idle');
  });
}

for (const key of ['Space', 'Enter']) {
  test(`holding ${key} picks up or drops once per key press`, async ({
    page,
  }) => {
    await page.evaluate(() => {
      const {
        sensorManager: manager,
        sensorFixture: {Draggable, Feedback},
      } = window;
      manager.registry.register(Feedback, {
        dropAnimation: null,
        keyboardTransition: null,
      });
      const element = document.createElement('button');
      element.textContent = 'Drag';
      document.body.append(element);
      new Draggable({id: 'button', element}, manager).register();
      const events: string[] = [];
      for (const name of ['dragstart', 'dragmove', 'dragend'] as const) {
        manager.monitor.addEventListener(name, () => {
          events.push(name);
        });
      }
      element.addEventListener('click', () => events.push('click'));
      Object.assign(window, {events});
    });
    const state = () =>
      page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        return {
          events: (window as unknown as {events: string[]}).events,
          status: window.sensorManager.dragOperation.status.current,
        };
      });
    // Playwright sends repeated keydown events until the key is released.
    const hold = async (key: string, count: number) => {
      for (let i = 0; i < count; i++) {
        await page.keyboard.down(key);
        await page.evaluate(() => new Promise(requestAnimationFrame));
      }
    };

    await page.locator('button').focus();
    await hold(key, 4);
    expect(await state()).toEqual({events: ['dragstart'], status: 'dragging'});
    await page.keyboard.up(key);

    // Arrow keys still repeat.
    await hold('ArrowDown', 3);
    await page.keyboard.up('ArrowDown');

    await hold(key, 4);
    await page.keyboard.up(key);
    expect(await state()).toEqual({
      events: ['dragstart', 'dragmove', 'dragmove', 'dragmove', 'dragend'],
      status: 'idle',
    });
  });
}

test('holding Enter to drop does not click during the drop animation', async ({
  page,
}) => {
  await page.evaluate(() => {
    const {
      sensorManager: manager,
      sensorFixture: {Draggable, Feedback},
    } = window;
    manager.registry.register(Feedback, {
      dropAnimation: {duration: 1000, easing: 'linear'},
      keyboardTransition: null,
    });
    const element = document.createElement('button');
    element.textContent = 'Drag';
    document.body.append(element);
    new Draggable({id: 'button', element}, manager).register();
    const clicks: Event[] = [];
    element.addEventListener('click', (event) => clicks.push(event));
    Object.assign(window, {clicks});
  });
  await page.locator('button').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.down('Enter');
  await expect
    .poll(() =>
      page.evaluate(() => window.sensorManager.dragOperation.status.current)
    )
    .toBe('dropped');
  for (let i = 0; i < 3; i++) await page.keyboard.down('Enter');
  expect(
    await page.evaluate(() => ({
      clicks: (window as unknown as {clicks: Event[]}).clicks.length,
      status: window.sensorManager.dragOperation.status.current,
    }))
  ).toEqual({clicks: 0, status: 'dropped'});
  await page.keyboard.up('Enter');
});

test('Escape cancels while the key that started the drag is held', async ({
  page,
}) => {
  await page.locator('div').focus();
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  const status = await page.evaluate(() => {
    const {monitor, dragOperation} = window.sensorManager;
    const results: boolean[] = [];
    monitor.addEventListener('dragend', ({canceled}) => {
      results.push(canceled);
    });
    Object.assign(window, {results});
    return dragOperation.status.current;
  });
  expect(status).toBe('dragging');
  await page.keyboard.press('Escape');
  await page.keyboard.up('Space');
  expect(
    await page.evaluate(
      () => (window as unknown as {results: boolean[]}).results
    )
  ).toEqual([true]);
});

test('aborted keyboard startup leaves a replacement keyboard drag in control', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const {
      sensorManager: manager,
      sensorFixture: {Draggable, AutoScroller},
    } = window;
    const autoScroller = manager.registry.register(AutoScroller);
    const element = document.createElement('button');
    document.body.append(element);
    new Draggable({id: 'replacement', element}, manager).register();
    const start = (target: Element) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: ' ',
          bubbles: true,
          cancelable: true,
        })
      );
    const detach = manager.monitor.addEventListener('beforedragstart', () => {
      detach();
      manager.dragOperation.controller!.abort();
      start(element);
    });

    start(document.querySelector('div')!);
    await new Promise(requestAnimationFrame);
    const id = manager.dragOperation.source?.id;
    const disabled = autoScroller.disabled;
    element.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      })
    );
    await new Promise(requestAnimationFrame);
    return {
      id,
      disabled,
      idle: manager.dragOperation.status.idle,
      restored: !autoScroller.disabled,
    };
  });
  expect(result).toEqual({
    id: 'replacement',
    disabled: true,
    idle: true,
    restored: true,
  });
});

test('keyboard release keeps automatic scrolling disabled through the last accepted scroll', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const {
      sensorManager: manager,
      sensorFixture: {AutoScroller, Feedback},
    } = window;
    const autoScroller = manager.registry.register(AutoScroller);
    manager.registry.register(Feedback, {
      dropAnimation: null,
      keyboardTransition: null,
    });
    const element = document.querySelector('div')!;
    const container = document.createElement('section');
    container.style.cssText = 'overflow: auto; width: 200px; height: 100px';
    const spacer = document.createElement('div');
    spacer.style.height = '500px';
    document.body.append(container);
    container.append(element, spacer);
    const press = (key: string) =>
      element.dispatchEvent(
        new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})
      );
    const frame = () => new Promise(requestAnimationFrame);
    const ends: number[] = [];
    manager.monitor.addEventListener('dragend', () =>
      ends.push(container.scrollTop)
    );

    press(' ');
    await frame();
    // Move the center from 50px to 90px and unlock downward auto-scrolling.
    for (let i = 0; i < 4; i++) {
      press('ArrowDown');
      await frame();
    }
    // At half depth into the scroll zone, the 10px keyboard command scrolls
    // 125px. Re-enabling auto-scroll here replaces it with a single 12.5px step.
    press('ArrowDown');
    press('Enter');
    const draining = autoScroller.disabled;
    press('Enter');
    await frame();
    await frame();
    return {
      draining,
      ends,
      idle: manager.dragOperation.status.idle,
      restored: !autoScroller.disabled,
    };
  });
  expect(result).toEqual({
    draining: true,
    ends: [125],
    idle: true,
    restored: true,
  });
});

for (const cancel of [false, true]) {
  test(`keyboard release frees document input while a drop waits for ${cancel ? 'manager cancellation' : 'movement'}`, async ({
    page,
  }) => {
    const result = await page.evaluate(async (cancel) => {
      const {
        sensorManager: manager,
        sensorFixture: {AutoScroller, Feedback},
      } = window;
      const autoScroller = manager.registry.register(AutoScroller);
      manager.registry.register(Feedback, {dropAnimation: null});
      const source = document.querySelector('div')!;
      const input = document.body.appendChild(document.createElement('input'));
      const press = (element: Element, key: string) =>
        element.dispatchEvent(
          new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})
        );
      let resolve!: () => void;
      const movement = new Promise<void>((done) => (resolve = done));
      const ends: boolean[] = [];
      manager.monitor.addEventListener('dragmove', () => movement);
      manager.monitor.addEventListener('dragend', ({canceled}) =>
        ends.push(canceled)
      );

      press(source, ' ');
      await new Promise(requestAnimationFrame);
      press(source, 'ArrowDown');
      press(source, 'Enter');
      const keys = ['Tab', 'ArrowLeft', 'Escape'].map((key) =>
        press(input, key)
      );
      const waiting = autoScroller.disabled && !ends.length;
      if (cancel) manager.actions.stop({canceled: true});
      const endedEarly = ends.length > 0;
      resolve();
      await new Promise(requestAnimationFrame);
      return {
        keys,
        waiting,
        endedEarly,
        ends,
        restored: !autoScroller.disabled,
      };
    }, cancel);
    expect(result).toEqual({
      keys: [true, true, true],
      waiting: true,
      endedEarly: cancel,
      ends: [cancel],
      restored: true,
    });
  });
}
