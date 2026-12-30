import {configurator, Sensor} from '@dnd-kit/abstract';
import {effect} from '@dnd-kit/state';
import type {CleanupFunction} from '@dnd-kit/state';
import {
  getDocument,
  isElement,
  isKeyboardEvent,
  scrollIntoViewIfNeeded,
  Listeners,
  DOMRectangle,
} from '@dnd-kit/dom/utilities';

import type {DragDropManager} from '../../manager/index.ts';
import type {Draggable} from '../../entities/index.ts';
import {AutoScroller} from '../../plugins/index.ts';
import {isKeyboardKey, type KeyCode} from './KeyboardSensor.helpers.ts';

export type {KeyCode};

export type KeyboardCodes = {
  start: KeyCode[];
  cancel: KeyCode[];
  end: KeyCode[];
  up: KeyCode[];
  down: KeyCode[];
  left: KeyCode[];
  right: KeyCode[];
};

export interface KeyboardSensorOptions {
  /**
   * The offset by which the keyboard sensor should move the draggable.
   *
   * @default 10
   */
  offset?: number | {x: number; y: number};
  /**
   * The keyboard keys that activate the keyboard sensor.
   *
   * @default {
   *   start: ['Space', 'Enter'],
   *   cancel: ['Escape'],
   *   end: ['Space', 'Enter', 'Tab'],
   *   up: ['ArrowUp'],
   *   down: ['ArrowDown'],
   *   left: ['ArrowLeft'],
   *   right: ['ArrowRight']
   * }
   */
  keyboardCodes?: KeyboardCodes;
  /**
   * Function that determines if the keyboard sensor should activate.
   */
  preventActivation?: (event: KeyboardEvent, source: Draggable) => boolean;
}

const defaults = Object.freeze<Required<KeyboardSensorOptions>>({
  offset: 10,
  keyboardCodes: {
    start: ['Space', 'Enter'],
    cancel: ['Escape'],
    end: ['Space', 'Enter', 'Tab'],
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
  },
  preventActivation(event, source) {
    const target = source.handle ?? source.element;
    return event.target !== target;
  },
});

/**
 * The KeyboardSensor class is an input sensor that handles Keyboard events.
 */
export class KeyboardSensor extends Sensor<
  DragDropManager,
  KeyboardSensorOptions
> {
  constructor(
    public manager: DragDropManager,
    public options?: KeyboardSensorOptions
  ) {
    super(manager);
  }

  #unbindKeyDown?: CleanupFunction;
  #cleanupFunctions: CleanupFunction[] = [];

  protected listeners = new Listeners();

  public bind(source: Draggable, options = this.options): CleanupFunction {
    const unbind = effect(() => {
      const target = source.handle ?? source.element;
      const listener: EventListener = (event: Event) => {
        if (isKeyboardEvent(event)) {
          this.handleSourceKeyDown(event, source, options);
        }
      };

      if (target) {
        target.addEventListener('keydown', listener);

        return () => {
          target.removeEventListener('keydown', listener);
        };
      }
    });

    return unbind;
  }

  protected handleSourceKeyDown = (
    event: KeyboardEvent,
    source: Draggable,
    options: KeyboardSensorOptions | undefined
  ) => {
    if (this.disabled || event.defaultPrevented) {
      return;
    }

    if (!isElement(event.target)) {
      return;
    }

    if (source.disabled) {
      return;
    }

    const {
      keyboardCodes = defaults.keyboardCodes,
      preventActivation = defaults.preventActivation,
    } = options ?? {};

    if (!isKeyboardKey(event, keyboardCodes.start)) {
      return;
    }

    if (preventActivation?.(event, source)) return;

    // A held key keeps firing keydown events. Only a new press starts a drag.
    if (event.repeat) {
      event.preventDefault();
      return;
    }

    if (!this.manager.dragOperation.status.idle) {
      return;
    }

    this.handleStart(event, source, options);
  };

  protected handleStart(
    event: KeyboardEvent,
    source: Draggable,
    options: KeyboardSensorOptions | undefined
  ) {
    const {element} = source;

    if (!element) {
      throw new Error('Source draggable does not have an associated element');
    }

    event.preventDefault();
    event.stopImmediatePropagation();

    scrollIntoViewIfNeeded(element);

    const {center} = new DOMRectangle(element);
    const controller = this.manager.actions.start({
      event,
      coordinates: {
        x: center.x,
        y: center.y,
      },
      source,
    });

    // A synchronous rollback may already have started a replacement drag.
    // This activation has not installed any listeners to clean up yet.
    if (controller.signal.aborted) return;

    const sourceDocument = getDocument(element);
    this.#unbindKeyDown = this.listeners.bind(sourceDocument, {
      type: 'keydown',
      listener: (event: KeyboardEvent) =>
        this.handleKeyDown(event, source, options),
      options: {capture: true},
    });
    this.#cleanupFunctions.push(
      this.listeners.bind(controller.signal, {
        type: 'abort',
        listener: () => this.cleanup(),
        options: {once: true},
      })
    );
    this.sideEffects();
  }

  protected handleKeyDown(
    event: KeyboardEvent,
    _source: Draggable,
    options: KeyboardSensorOptions | undefined
  ) {
    const {keyboardCodes = defaults.keyboardCodes} = options ?? {};

    if (isKeyboardKey(event, [...keyboardCodes.end, ...keyboardCodes.cancel])) {
      event.preventDefault();
      const canceled = isKeyboardKey(event, keyboardCodes.cancel);

      // The key that started the drag can still be held down.
      if (event.repeat && !canceled) return;

      this.handleEnd(event, canceled);
      return;
    }

    if (isKeyboardKey(event, keyboardCodes.up)) {
      this.handleMove('up', event);
    } else if (isKeyboardKey(event, keyboardCodes.down)) {
      this.handleMove('down', event);
    }

    if (isKeyboardKey(event, keyboardCodes.left)) {
      this.handleMove('left', event);
    } else if (isKeyboardKey(event, keyboardCodes.right)) {
      this.handleMove('right', event);
    }
  }

  protected handleEnd(event: Event, canceled: boolean) {
    // Stop capturing keys before stop() can dispatch more events. Keep auto-
    // scrolling disabled until the controller releases the accepted scroll.
    this.#releaseInput();
    this.manager.actions.stop({event, canceled});
  }

  protected handleMove(
    direction: 'up' | 'down' | 'left' | 'right',
    event: KeyboardEvent
  ) {
    const {shape} = this.manager.dragOperation;
    const factor = event.shiftKey ? 5 : 1;
    let by = {
      x: 0,
      y: 0,
    };
    let offset = this.options?.offset ?? defaults.offset;

    if (typeof offset === 'number') {
      offset = {x: offset, y: offset};
    }

    if (!shape) {
      return;
    }

    switch (direction) {
      case 'up':
        by = {x: 0, y: -offset.y * factor};
        break;
      case 'down':
        by = {x: 0, y: offset.y * factor};
        break;
      case 'left':
        by = {x: -offset.x * factor, y: 0};
        break;
      case 'right':
        by = {x: offset.x * factor, y: 0};
        break;
    }

    if (by.x || by.y) {
      event.preventDefault();

      this.manager.actions.move({
        event,
        by,
      });
    }
  }

  private sideEffects() {
    const autoScroller = this.manager.registry.plugins.get(AutoScroller as any);

    if (autoScroller?.disabled === false) {
      this.#cleanupFunctions.push(() => autoScroller.enable());
      autoScroller.disable();
    }
  }

  #releaseInput() {
    const unbind = this.#unbindKeyDown;
    this.#unbindKeyDown = undefined;
    unbind?.();
  }

  protected cleanup() {
    this.#releaseInput();
    const cleanups = this.#cleanupFunctions;
    this.#cleanupFunctions = [];
    cleanups.forEach((cleanup) => cleanup());
  }

  public destroy() {
    this.cleanup();
    // Remove all event listeners
    this.listeners.clear();
  }

  static configure = configurator(KeyboardSensor);

  static defaults = defaults;
}
