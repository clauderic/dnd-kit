import {afterEach, beforeEach, describe, expect, it, spyOn} from 'bun:test';
import {DragDropManager, Draggable} from '@dnd-kit/abstract';
import {
  AutoScroller,
  Scroller,
  type DragDropManager as DOMManager,
} from '@dnd-kit/dom';
import {scheduler} from '@dnd-kit/dom/utilities';
import {signal} from '@dnd-kit/state';

import {ScrollIntentTracker} from '../src/core/plugins/scrolling/ScrollIntent.ts';
import {
  canScroll,
  detectScrollIntent,
  ScrollDirection,
} from '../src/utilities/scroll/index.ts';
import {parseTransform} from '../src/utilities/transform/parseTransform.ts';

const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const previousRAF = Object.getOwnPropertyDescriptor(
  globalThis,
  'requestAnimationFrame'
);
const frames: (() => void)[] = [];

beforeEach(() => {
  Object.assign(globalThis, {
    window: {getComputedStyle: (element: Element) => element},
    requestAnimationFrame: (flush: () => void) => frames.push(flush),
  });
});

afterEach(() => {
  for (const flush of frames.splice(0)) flush();
  if (previousWindow)
    Object.defineProperty(globalThis, 'window', previousWindow);
  else Reflect.deleteProperty(globalThis, 'window');
  if (previousRAF)
    Object.defineProperty(globalThis, 'requestAnimationFrame', previousRAF);
  else Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
});

function scrollable(transform = 'none') {
  return {
    ownerDocument: {},
    transform,
    clientWidth: 100,
    clientHeight: 100,
    scrollWidth: 300,
    scrollHeight: 300,
    scrollTop: 50,
    scrollLeft: 50,
    scrollBy({left = 0, top = 0}: ScrollToOptions) {
      this.scrollLeft += left;
      this.scrollTop += top;
    },
    getBoundingClientRect: () => ({left: 0, top: 0, width: 100, height: 100}),
  } as unknown as Element;
}

describe('scroll geometry', () => {
  it('checks scroll limits without measuring a bounding rectangle', () => {
    const element = scrollable();
    element.getBoundingClientRect = () => {
      throw new Error('unnecessary layout read');
    };
    expect(canScroll(element, {x: -50, y: 150})).toEqual({
      left: false,
      right: true,
      top: true,
      bottom: false,
      x: true,
      y: true,
    });
  });

  it('preserves the preferred edges when thresholds overlap and axes invert', () => {
    const element = scrollable('matrix(-1, 0, 0, -1, 0, 0)');
    const center = {x: 50, y: 50};
    const thresholds = {x: 1, y: 1};
    expect(
      detectScrollIntent(element, center, undefined, 10, thresholds)
    ).toEqual({
      direction: {x: ScrollDirection.Reverse, y: ScrollDirection.Forward},
      speed: {x: 5, y: 5},
    });
    const intent = {x: ScrollDirection.Reverse, y: ScrollDirection.Forward};
    expect(detectScrollIntent(element, center, intent, 10, thresholds)).toEqual(
      {
        direction: {x: ScrollDirection.Forward, y: ScrollDirection.Reverse},
        speed: {x: 5, y: 5},
      }
    );
  });

  it('combines CSS scale and translate with a 3D matrix', () => {
    expect(
      parseTransform({
        transform:
          'matrix3d(2, 0, 0, 0, 0, -3, 0, 0, 0, 0, 1, 0, 12, 13, 0, 1)',
        scale: '0 2',
        translate: '1px -1px 3px',
      })
    ).toEqual({x: 13, y: 12, z: 3, scaleX: 0, scaleY: -6});
  });
});

describe('drag scrolling', () => {
  it('applies both axes in a single instant step regardless of CSS scroll behavior', () => {
    const manager = new DragDropManager() as unknown as DOMManager;
    const scroller = new Scroller(manager);
    const element = scrollable();
    const scrollBy = spyOn(element, 'scrollBy');
    scroller.getScrollableElements = () => new Set([element]);

    try {
      expect(scroller.scroll({by: {x: -1, y: -1}})).toBe(true);
      frames.shift()!();
      expect(scrollBy).toHaveBeenCalledTimes(1);
      expect(scrollBy).toHaveBeenCalledWith({
        left: -25,
        top: -25,
        behavior: 'instant',
      });
      expect([element.scrollLeft, element.scrollTop]).toEqual([25, 25]);
    } finally {
      scroller.destroy();
      manager.destroy();
    }
  });
});

describe('scroll cleanup', () => {
  it('unlocks only observed directions and stops tracking on disposal', () => {
    const delta = signal({x: 0, y: 0});
    const initialized = signal(true);
    const tracker = new ScrollIntentTracker({
      dragOperation: {
        status: {
          get initialized() {
            return initialized.value;
          },
        },
        position: {
          get delta() {
            return delta.value;
          },
        },
      },
    } as unknown as ConstructorParameters<typeof ScrollIntentTracker>[0]);

    expect(tracker.current.isLocked()).toBe(true);
    delta.value = {x: 1, y: 0};
    expect(tracker.current.x.isLocked(ScrollDirection.Forward)).toBe(false);
    expect(tracker.current.x.isLocked(ScrollDirection.Reverse)).toBe(true);
    expect(tracker.current.y.isLocked()).toBe(true);
    delta.value = {x: 0, y: -1};
    expect(tracker.current.x.isLocked(ScrollDirection.Reverse)).toBe(false);
    expect(tracker.current.y.isLocked(ScrollDirection.Reverse)).toBe(false);

    initialized.value = false;
    initialized.value = true;
    expect(tracker.current.isLocked()).toBe(true);
    tracker.destroy();
    delta.value = {x: 1, y: 0};
    expect(tracker.current.isLocked()).toBe(true);
  });

  for (const scenario of [
    'auto-scroll',
    'failed scroll',
    'frame reentry',
    'synchronous fallback',
  ]) {
    it(`preserves an accepted keyboard scroll during ${scenario}`, async () => {
      class KeyEvent extends Event {}
      Object.assign(window, {KeyboardEvent: KeyEvent});
      const manager = new DragDropManager();
      const source = new Draggable({id: 'source', register: false}, manager);
      source.register();
      const {plugins} = (manager as unknown as DOMManager).registry;
      const scroller = plugins.register(Scroller);
      const element = scrollable();
      scroller.getScrollableElements = () => new Set([element]);
      const ends: number[] = [];
      manager.monitor.addEventListener('dragend', () => {
        ends.push(element.scrollTop);
      });

      try {
        manager.actions.start({
          source,
          coordinates: {x: 50, y: 50},
          event: new KeyEvent('keydown'),
        });
        await manager.renderer.rendering;
        // Unlock downward auto-scrolling at half depth into the edge zone.
        manager.actions.move({to: {x: 50, y: 90}});
        await new Promise((resolve) => setTimeout(resolve, 0));
        const synchronous = scenario === 'synchronous fallback';
        if (synchronous)
          Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
        const release = () => {
          manager.actions.move({by: {x: 0, y: 2}});
          if (synchronous) manager.actions.move({by: {x: 0, y: 2}});
          manager.actions.stop();
        };
        if (scenario === 'frame reentry') {
          // The keyboard command schedules a second callback while the
          // current frame still has a coalesced automatic scroll to flush.
          scheduler.schedule(release);
          expect(scroller.scroll()).toBe(true);
          frames.shift()!();
        } else {
          release();
        }
        if (scenario === 'auto-scroll') plugins.register(AutoScroller);
        if (scenario === 'failed scroll') {
          expect(scroller.scroll({by: {x: 1, y: 0}})).toBe(false);
        }
        if (!synchronous) frames.shift()!();
        await new Promise((resolve) => setTimeout(resolve, 0));
        // Each accepted command scrolls 25px, twice the automatic step.
        expect(ends).toEqual([synchronous ? 100 : 75]);
      } finally {
        manager.destroy();
      }
    });
  }

  for (const scenario of ['drop', 'cancel', 'unrelated task failure']) {
    it(`handles keyboard scrolling on same-frame release (${scenario})`, async () => {
      const canceled = scenario === 'cancel';
      class KeyEvent extends Event {}
      Object.assign(window, {KeyboardEvent: KeyEvent});
      const manager = new DragDropManager();
      const source = new Draggable({id: 'source', register: false}, manager);
      source.register();
      const scroller = new Scroller(manager as unknown as DOMManager);
      const element = scrollable();
      scroller.getScrollableElements = () => new Set([element]);
      const ends: number[] = [];
      manager.monitor.addEventListener('dragend', () => {
        ends.push(element.scrollLeft);
      });

      try {
        manager.actions.start({
          source,
          coordinates: {x: 0, y: 0},
          event: new KeyEvent('keydown'),
        });
        await manager.renderer.rendering;
        if (scenario === 'unrelated task failure') {
          scheduler.schedule(() => {
            throw new Error('another manager');
          });
        }
        manager.actions.move({by: {x: -1, y: 0}});
        manager.actions.stop({canceled});
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(ends).toEqual(canceled ? [50] : []);
        expect(element.scrollLeft).toBe(50);

        const flush = frames.shift()!;
        if (scenario === 'unrelated task failure') {
          expect(flush).toThrow('another manager');
        } else {
          flush();
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(ends).toEqual([canceled ? 50 : 25]);
        expect(element.scrollLeft).toBe(canceled ? 50 : 25);
        expect(manager.dragOperation.status.idle).toBe(true);
      } finally {
        scroller.destroy();
        manager.destroy();
      }
    });
  }

  it('discards queued writes when the drag ends before the next frame', async () => {
    const manager = new DragDropManager();
    const source = new Draggable({id: 'source', register: false}, manager);
    source.register();
    const scroller = new Scroller(manager as unknown as DOMManager);
    const element = scrollable();
    scroller.getScrollableElements = () => new Set([element]);

    try {
      manager.actions.start({source, coordinates: {x: 0, y: 0}});
      await manager.renderer.rendering;
      expect(scroller.scroll({by: {x: -1, y: 0}})).toBe(true);
      manager.actions.stop({canceled: true});
      frames.shift()!();
      expect(element.scrollLeft).toBe(50);
    } finally {
      scroller.destroy();
      manager.destroy();
    }
  });

  it('discards a pending scroll when the scroller is destroyed', () => {
    const manager = new DragDropManager() as unknown as DOMManager;
    const scroller = new Scroller(manager);
    const element = scrollable();
    scroller.getScrollableElements = () => new Set([element]);

    try {
      expect(scroller.scroll({by: {x: -1, y: 0}})).toBe(true);
      frames.shift()!();
      expect(element.scrollLeft).toBe(25);
      expect(scroller.scroll({by: {x: -1, y: 0}})).toBe(true);
      scroller.destroy();
      frames.shift()!();
      expect(element.scrollLeft).toBe(25);
    } finally {
      scroller.destroy();
      manager.destroy();
    }
  });

  it('does not restart scrolling from an interval queued before teardown', async () => {
    let calls = 0;
    const scroller = {scroll: () => ++calls > 0};
    const manager = {
      registry: {plugins: {get: () => scroller}},
      dragOperation: {status: {dragging: true}},
    } as unknown as DOMManager;
    const scheduled = new Promise<void>((resolve) => {
      Object.assign(globalThis, {
        requestAnimationFrame: (flush: () => void) => {
          frames.push(flush);
          resolve();
        },
      });
    });
    const autoScroller = new AutoScroller(manager);
    await scheduled;
    autoScroller.destroy();
    frames.shift()!();
    expect(calls).toBe(1);
  });
});
