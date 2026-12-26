import {expect, test} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import type {} from './fixtures/feedback-clone.ts';

let fixture: string;
test.beforeAll(async () => {
  // Bundle the fixture for both static CI hosting and the development server.
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: false,
      lib: {
        entry: fileURLToPath(
          new URL('./fixtures/feedback-clone.ts', import.meta.url)
        ),
        name: 'feedbackFixture',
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

for (const scenario of [
  'immediate drop',
  'pending animation',
  'throwing animation',
  'rejected animation',
  'canceled web animation',
  'teardown during web animation',
  'rejected render',
] as const) {
  test(`feedback releases the source (${scenario})`, async ({page}) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.setContent(
      '<!doctype html><div style="height: 40px; width: 40px"></div>'
    );
    await page.addScriptTag({content: fixture});
    const result = await page.evaluate(async (scenario) => {
      const {DragDropManager, Draggable, Feedback} = window.feedbackFixture;
      const element = document.querySelector('div')!;
      let exercised = false;
      let finish!: () => void;
      const animation = () => {
        if (scenario === 'pending animation')
          return new Promise<void>((resolve) => (finish = resolve));
        exercised =
          scenario === 'throwing animation' ||
          scenario === 'rejected animation';
        if (scenario === 'throwing animation') throw new Error('animation');
        return Promise.reject(new Error('animation'));
      };
      const dropAnimation = scenario.endsWith('web animation')
        ? {duration: 60_000}
        : animation;
      const manager = new DragDropManager({
        plugins: [Feedback.configure({dropAnimation})],
        sensors: [],
      });
      const source = new Draggable({id: 'card', element}, manager);
      source.register();
      const frame = () => new Promise(requestAnimationFrame);
      try {
        manager.actions.start({source, coordinates: {x: 10, y: 10}});
        await Promise.resolve();
        if (scenario === 'immediate drop') {
          exercised = element.hasAttribute('data-dnd-dragging');
        } else {
          manager.actions.move({by: {x: 30, y: 0}});
        }
        if (scenario === 'canceled web animation') {
          manager.monitor.addEventListener('dragend', () => {
            const slot = document.querySelector<HTMLElement>(
              '[data-dnd-placeholder]'
            )!;
            slot.style.height = '80px';
            slot.style.width = '120px';
          });
        } else if (scenario === 'rejected render') {
          manager.renderer = {
            get rendering() {
              if (!manager.dragOperation.status.dropped)
                return Promise.resolve();
              exercised = true;
              return Promise.reject(new Error('render'));
            },
          };
        }
        manager.actions.stop();
        await frame();
        if (scenario === 'pending animation') {
          exercised = source.status === 'dropping';
          finish();
        } else if (scenario === 'canceled web animation') {
          const [running] = element.getAnimations();
          const [from, to] = (running.effect as KeyframeEffect).getKeyframes();
          exercised =
            from.minHeight === '40px' &&
            from.maxWidth === '40px' &&
            to.maxHeight === '80px' &&
            to.minWidth === '120px';
          running?.cancel();
        } else if (scenario === 'teardown during web animation') {
          const [drop] = element.getAnimations();
          const unrelated = element.animate({opacity: [1, 0]}, 60_000);
          const started = source.status === 'dropping';
          manager.destroy();
          await frame();
          exercised =
            started &&
            drop.playState === 'idle' &&
            unrelated.playState === 'running';
          unrelated.cancel();
        }
        await frame();
        return {
          exercised,
          status: source.status,
          idle: manager.dragOperation.status.idle,
          leftover: !!document.querySelector(
            '[data-dnd-placeholder], [data-dnd-dragging], [data-dnd-dropping]'
          ),
        };
      } finally {
        manager.destroy();
        source.destroy();
      }
    }, scenario);
    expect(result).toEqual({
      exercised: true,
      status: 'idle',
      idle: true,
      leftover: false,
    });
    expect(errors).toEqual([]);
  });
}

for (const next of [
  'none',
  'initializing',
  'completed',
  'canceled',
  'plugin removed',
] as const) {
  test(`only the last keyboard drop can restore focus (${next})`, async ({
    page,
  }) => {
    await page.setContent(
      '<!doctype html><button id="first">First</button><button id="second">Second</button>'
    );
    await page.addScriptTag({content: fixture});
    const result = await page.evaluate(async (next) => {
      const {DragDropManager, Draggable, Feedback} = window.feedbackFixture;
      const manager = new DragDropManager({
        plugins: [Feedback.configure({dropAnimation: () => {}})],
        sensors: [],
      });
      const first = document.getElementById('first')!;
      const second = document.getElementById('second')!;
      const a = new Draggable({id: 'first', element: first}, manager);
      const b = new Draggable({id: 'second', element: second}, manager);
      a.register();
      b.register();
      const frame = () => new Promise(requestAnimationFrame);
      const coordinates = {x: 10, y: 10};
      try {
        manager.actions.start({
          source: a,
          coordinates,
          event: new KeyboardEvent('keydown', {code: 'Space'}),
        });
        await frame();
        manager.actions.move({by: {x: 20, y: 0}});
        await frame();
        manager.actions.stop();

        // Queue this callback before the asynchronous drop queues its focus frame.
        await frame();
        if (!manager.dragOperation.status.idle)
          throw new Error('drop still active');
        second.focus();
        if (next === 'plugin removed') {
          manager.registry.plugins.unregister(Feedback);
        } else if (next !== 'none') {
          if (next === 'initializing') {
            manager.renderer = {rendering: new Promise<void>(() => {})};
          }
          manager.actions.start({source: b, coordinates});
          if (next === 'canceled') manager.actions.stop({canceled: true});
          if (next === 'completed') {
            await manager.renderer.rendering;
            manager.actions.stop();
          }
        }
        await frame();
        return {
          focus: document.activeElement?.id,
          status: manager.dragOperation.status.current,
        };
      } finally {
        manager.destroy();
        a.destroy();
        b.destroy();
      }
    }, next);
    expect(result.status).toBe(
      next === 'initializing' ? 'initializing' : 'idle'
    );
    expect(result.focus).toBe(next === 'none' ? 'first' : 'second');
  });
}

for (const fail of [false, true]) {
  test(
    fail
      ? 'a failed drop releases the paused keyboard transition'
      : 'dropping mid-keyboard transition lands on the placeholder',
    async ({page}) => {
      await page.setContent(
        '<!doctype html><div style="height: 40px; width: 40px"></div>'
      );
      await page.addScriptTag({content: fixture});
      const result = await page.evaluate(async (fail) => {
        const {DragDropManager, Draggable, Feedback} = window.feedbackFixture;
        const element = document.querySelector('div')!;
        const manager = new DragDropManager({
          plugins: [
            Feedback.configure({
              keyboardTransition: {duration: 60_000, easing: 'linear'},
              dropAnimation: {duration: 60_000},
            }),
          ],
          sensors: [],
        });
        const source = new Draggable({id: 'card', element}, manager);
        source.register();
        const frame = () => new Promise(requestAnimationFrame);

        try {
          manager.actions.start({
            source,
            coordinates: {x: 10, y: 10},
            event: new KeyboardEvent('keydown', {code: 'Space'}),
          });
          await frame();
          manager.actions.move({by: {x: 100, y: 0}});
          await frame();
          // Seek to a known intermediate position while the transition is running.
          const [transition] = element.getAnimations();
          transition.currentTime = 15_000;
          let failed = false;
          if (fail) {
            element.animate = () => {
              failed = true;
              throw new Error('cannot create the drop animation');
            };
          }
          manager.actions.stop();
          await frame();

          if (fail) {
            return {
              failed,
              paused: transition.playState === 'paused',
              idle: manager.dragOperation.status.idle,
            };
          }
          const drop = element
            .getAnimations()
            .find((item) => item !== transition)!;
          const [from, to] = (drop.effect as KeyframeEffect).getKeyframes();
          drop.finish();
          await frame();
          return {
            from: parseFloat(String(from.translate)),
            to: parseFloat(String(to.translate)),
            idle: manager.dragOperation.status.idle,
          };
        } finally {
          manager.destroy();
          source.destroy();
        }
      }, fail);
      if (fail) {
        expect(result).toEqual({failed: true, paused: false, idle: true});
      } else {
        expect(result.from).toBeCloseTo(25, 0);
        expect(result.to).toBeCloseTo(0);
        expect(result.idle).toBe(true);
      }
    }
  );
}

for (const change of [
  'descendant content',
  'target replacement',
  'target registration',
] as const) {
  test(`clone feedback retains target geometry after ${change}`, async ({
    page,
  }) => {
    // This fixture supplies its own DOM. Keep it in view rather than appending
    // its targets below the nested story, where collision measurement clips them.
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({content: fixture});
    const result = await page.evaluate(async (change) => {
      const {
        createPlaceholder,
        createElementMutationObserver,
        DragDropManager,
        Draggable,
        Droppable,
        ProxiedElements,
      } = window.feedbackFixture;
      const manager = new DragDropManager({plugins: [], sensors: []});
      const element = document.createElement('div');
      element.innerHTML =
        '<header style="width: 120px; height: 40px">Original</header>';
      document.body.appendChild(element);
      let header = element.firstElementChild!;
      const source = new Draggable({id: 'source', element}, manager);
      const self = new Droppable({id: 'source', element: header}, manager);
      const targets = [self];
      self.register();
      const placeholder = createPlaceholder(source, 'clone')!;
      document.body.appendChild(placeholder.element);
      let updates = 0;
      const observer = createElementMutationObserver(
        element,
        placeholder.element,
        () => {
          updates++;
          placeholder.updateChildren();
        }
      );
      const frame = () => new Promise(requestAnimationFrame);
      const initialProxy = self.proxy!;
      const originalHeader = header;
      try {
        // No droppable uses the source root: it still needs a layout placeholder.
        const rootMapping =
          ProxiedElements.get(element) === placeholder.element;
        if (change === 'descendant content') {
          header.setAttribute('data-count', '2');
          await frame();
          header.firstChild!.textContent = 'Updated';
        } else if (change === 'target replacement') {
          header = header.cloneNode(true) as Element;
          element.replaceChildren(header);
          self.element = header;
        } else {
          const child = document.createElement('div');
          child.style.cssText = 'width: 80px; height: 30px';
          element.appendChild(child);
          const target = new Droppable({id: 'child', element: child}, manager);
          target.register();
          targets.push(target);
        }
        await frame();
        const afterUpdate = updates;
        await frame();
        const geometry = targets.map((target) => {
          const shape = target.refreshShape()!.boundingRectangle;
          return {
            connected: target.element!.isConnected,
            insidePlaceholder: placeholder.element.contains(target.element!),
            width: shape.width,
            height: shape.height,
          };
        });
        const copiedText = self.element!.textContent;
        const mapping = ProxiedElements.get(header) === self.proxy;
        const previousMappingRemoved =
          originalHeader === header || !ProxiedElements.has(originalHeader);
        const proxyReplaced =
          self.proxy !== initialProxy && !initialProxy.isConnected;
        observer.disconnect();
        placeholder.element.remove();
        const released =
          targets.every((target) => target.proxy === undefined) &&
          !ProxiedElements.has(element) &&
          !ProxiedElements.has(header) &&
          self.element === header;
        // Repeated cleanup must not erase a mapping acquired by a later owner.
        const nextProxy = document.createElement('div');
        self.proxy = nextProxy;
        ProxiedElements.set(element, nextProxy);
        ProxiedElements.set(header, nextProxy);
        placeholder.element.remove();
        const laterOwnerRetained =
          self.proxy === nextProxy &&
          ProxiedElements.get(element) === nextProxy &&
          ProxiedElements.get(header) === nextProxy;
        self.proxy = undefined;
        ProxiedElements.delete(element);
        ProxiedElements.delete(header);
        return {
          rootMapping,
          mapping,
          previousMappingRemoved,
          proxyReplaced,
          geometry,
          copiedText,
          updates,
          afterUpdate,
          released,
          laterOwnerRetained,
        };
      } finally {
        observer.disconnect();
        placeholder.element.remove();
        for (const target of targets) target.destroy();
        source.destroy();
        manager.destroy();
        element.remove();
      }
    }, change);
    expect(result.rootMapping).toBe(true);
    expect(result.mapping).toBe(true);
    expect(result.previousMappingRemoved).toBe(true);
    expect(result.proxyReplaced).toBe(true);
    expect(result.geometry).toEqual([
      {connected: true, insidePlaceholder: true, width: 120, height: 40},
      ...(change === 'target registration'
        ? [{connected: true, insidePlaceholder: true, width: 80, height: 30}]
        : []),
    ]);
    expect(result.updates).toBe(result.afterUpdate);
    expect(result.updates).toBe(change === 'descendant content' ? 2 : 1);
    if (change === 'descendant content')
      expect(result.copiedText).toBe('Updated');
    expect(result.released).toBe(true);
    expect(result.laterOwnerRetained).toBe(true);
  });
}

test('text typed during the drop animation is kept', async ({page}) => {
  await page.setContent(
    '<!doctype html><button id="source">Source</button><input />'
  );
  await page.addScriptTag({content: fixture});
  await page.evaluate(async () => {
    const {DragDropManager, Draggable, Feedback, PreventSelection} =
      window.feedbackFixture;
    const manager = new DragDropManager({
      plugins: [
        Feedback.configure({dropAnimation: () => new Promise(() => {})}),
        PreventSelection,
      ],
      sensors: [],
    });
    const element = document.getElementById('source')!;
    const source = new Draggable({id: 'source', element}, manager);
    source.register();
    const frame = () => new Promise(requestAnimationFrame);
    manager.actions.start({source, coordinates: {x: 10, y: 10}});
    await frame();
    manager.actions.move({by: {x: 20, y: 0}});
    await frame();
    manager.actions.stop();
    await frame();
    if (source.status !== 'dropping') throw new Error('drop is not animating');
  });
  const input = page.locator('input');
  await input.focus();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(resolve))
  );
  await page.keyboard.type('typed');
  await expect(input).toHaveValue('typed');
});
