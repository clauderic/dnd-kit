import {effect} from '@dnd-kit/state';
import type {CleanupFunction} from '@dnd-kit/state';
import {
  Sensor,
  configurator,
  ActivationController,
  type ActivationConstraints,
} from '@dnd-kit/abstract';
import type {Coordinates} from '@dnd-kit/geometry';
import {
  getComputedStyles,
  getDocument,
  getDocuments,
  getEventCoordinates,
  getFrameTransform,
  getInteractiveElement,
  isElement,
  isHTMLElement,
  isPointerEvent,
  isTextInput,
  Listeners,
  scheduler,
} from '@dnd-kit/dom/utilities';

import type {DragDropManager} from '../../manager/index.ts';
import type {Draggable} from '../../entities/index.ts';

import {PointerActivationConstraints} from './PointerActivationConstraints.ts';

type Maybe<T> = T | undefined;

export interface PointerSensorOptions {
  activationConstraints?:
    | ActivationConstraints<PointerEvent>
    | ((
        event: PointerEvent,
        source: Draggable
      ) => ActivationConstraints<PointerEvent> | undefined);
  activatorElements?:
    | Maybe<Element>[]
    | ((source: Draggable) => Maybe<Element>[]);
  preventActivation?: (event: PointerEvent, source: Draggable) => boolean;
}

const defaults = Object.freeze<PointerSensorOptions>({
  activationConstraints(event, source) {
    const {pointerType, target} = event;

    if (
      pointerType === 'mouse' &&
      isElement(target) &&
      (source.handle === target || source.handle?.contains(target))
    ) {
      return undefined;
    }

    if (pointerType === 'touch') {
      return [
        new PointerActivationConstraints.Delay({value: 250, tolerance: 5}),
      ];
    }

    if (isTextInput(target) && !event.defaultPrevented) {
      return [
        new PointerActivationConstraints.Delay({value: 200, tolerance: 0}),
      ];
    }

    return [
      new PointerActivationConstraints.Delay({value: 200, tolerance: 10}),
      new PointerActivationConstraints.Distance({value: 5}),
    ];
  },
  preventActivation(event, source) {
    const {target} = event;

    // Touch-based dragging only works when the activator opts out of browser
    // gesture handling; otherwise the browser cancels the pointer stream for
    // scrolling and activation would immediately fail.
    if (event.pointerType === 'touch') {
      const activator = source.handle ?? source.element;
      if (activator) {
        const touchAction = getComputedStyles(activator).touchAction;
        if (touchAction !== 'none') {
          return true;
        }
      }
    }

    if (target === source.element) return false;
    if (target === source.handle) return false;
    if (!isElement(target)) return false;
    if (source.handle?.contains(target)) return false;

    const interactiveElement = getInteractiveElement(target);

    if (interactiveElement === source.element) return false;

    return Boolean(interactiveElement);
  },
});

type LatestState = {
  event: PointerEvent | undefined;
  coordinates: Coordinates | undefined;
};

/**
 * The PointerSensor class is an input sensor that handles Pointer events,
 * such as mouse, touch and pen interactions.
 */
export class PointerSensor extends Sensor<
  DragDropManager,
  PointerSensorOptions
> {
  #cleanup: Set<CleanupFunction> = new Set();
  #drag?: AbortController;

  protected listeners = new Listeners();

  protected initialCoordinates: Coordinates | undefined;

  protected controller: ActivationController<PointerEvent> | undefined;

  constructor(
    public manager: DragDropManager,
    public options?: PointerSensorOptions
  ) {
    super(manager);

    this.handleCancel = this.handleCancel.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  protected activationConstraints(
    event: PointerEvent,
    source: Draggable,
    options = this.options
  ) {
    const {activationConstraints = defaults.activationConstraints} =
      options ?? {};

    const constraints =
      typeof activationConstraints === 'function'
        ? activationConstraints(event, source)
        : activationConstraints;

    return constraints;
  }

  public bind(source: Draggable, options = this.options): CleanupFunction {
    const unbind = effect(() => {
      const controller = new AbortController();
      const {signal} = controller;
      const listener: EventListener = (event: Event) => {
        if (isPointerEvent(event)) {
          this.handlePointerDown(event, source, options);
        }
      };
      let targets = [source.handle ?? source.element];

      if (options?.activatorElements) {
        if (Array.isArray(options.activatorElements)) {
          targets = options.activatorElements;
        } else {
          targets = options.activatorElements(source);
        }
      }

      const unpatchWindows: CleanupFunction[] = [];

      for (const target of targets) {
        if (!target) continue;

        unpatchWindows.push(patchWindow(target.ownerDocument.defaultView));
        target.addEventListener('pointerdown', listener, {signal});
      }

      return () => {
        controller.abort();
        unpatchWindows.forEach((unpatchWindow) => unpatchWindow());
      };
    });

    return unbind;
  }

  protected handlePointerDown(
    event: PointerEvent,
    source: Draggable,
    options: PointerSensorOptions | undefined
  ) {
    if (
      this.disabled ||
      this.controller ||
      !event.isPrimary ||
      event.button !== 0 ||
      !isElement(event.target) ||
      source.disabled ||
      isCapturedBySensor(event) ||
      !this.manager.dragOperation.status.idle
    ) {
      return;
    }

    const {preventActivation = defaults.preventActivation} = options ?? {};

    if (preventActivation?.(event, source)) {
      return;
    }

    const {target} = event;
    const isNativeDraggable =
      isHTMLElement(target) &&
      target.draggable &&
      target.getAttribute('draggable') === 'true';

    const offset = getFrameTransform(source.element);
    const {x, y} = getEventCoordinates(event);

    this.initialCoordinates = {
      x: x * offset.scaleX + offset.x,
      y: y * offset.scaleY + offset.y,
    };

    const constraints = this.activationConstraints(event, source, options);
    (event as any).sensor = this;

    const controller = new ActivationController<PointerEvent>(
      constraints,
      (event) => this.handleStart(source, event)
    );

    controller.signal.onabort = () => this.handleCancel(event);
    this.controller = controller;

    // Only follow the pointer that started the interaction, so that other
    // pointers (such as a second finger on a touch screen) cannot move,
    // drop or cancel the drag operation.
    const {pointerId} = event;
    const forPointer =
      (listener: (event: PointerEvent) => void) => (event: PointerEvent) => {
        if (this.controller === controller && event.pointerId === pointerId) {
          listener(event);
        }
      };

    const documents = getDocuments();
    const unbindListeners = this.listeners.bind(documents, [
      {
        type: 'pointermove',
        listener: forPointer((event) => this.handlePointerMove(event, source)),
      },
      {
        type: 'pointerup',
        listener: forPointer(this.handlePointerUp),
        options: {
          capture: true,
        },
      },
      {
        type: 'pointercancel',
        listener: forPointer(this.handleCancel),
        // A child stopping propagation must not strand a pending activation.
        options: {capture: true},
      },
      {
        // Cancel activation if there is a competing Drag and Drop interaction
        type: 'dragstart',
        listener: isNativeDraggable ? this.handleCancel : preventDefault,
        options: {
          capture: true,
        },
      },
    ]);

    const cleanup = () => {
      unbindListeners();
      this.initialCoordinates = undefined;
    };

    this.#cleanup.add(cleanup);
    // An immediate activation can synchronously prevent the drag and clean up.
    controller.onEvent(event);
  }

  private latest: LatestState = {
    event: undefined,
    coordinates: undefined,
  };

  protected handleMove = () => {
    const {event, coordinates: to} = this.latest;

    if (!event || !to || !this.manager.dragOperation.status.dragging) {
      return;
    }

    this.latest.event = undefined;
    this.manager.actions.move({event, to});
  };

  protected handlePointerMove(event: PointerEvent, source: Draggable) {
    const activation = this.controller;
    if (activation?.activated === false) activation.onEvent(event);

    const {controller, status} = this.manager.dragOperation;
    if (
      activation !== this.controller ||
      !this.#drag ||
      this.#drag !== controller
    )
      return;

    if (status.initializing || status.dragging) {
      const coordinates = getEventCoordinates(event);
      const offset = getFrameTransform(source.element);

      coordinates.x = coordinates.x * offset.scaleX + offset.x;
      coordinates.y = coordinates.y * offset.scaleY + offset.y;

      event.preventDefault();
      event.stopPropagation();

      this.latest.event = event;
      this.latest.coordinates = coordinates;

      if (status.dragging) {
        scheduler.schedule(this.handleMove);
      }
    }
  }

  private handlePointerUp(event: PointerEvent) {
    const {dragOperation, actions} = this.manager;
    const drag = this.#drag;
    if (!drag || drag !== dragOperation.controller) return this.cleanup();

    event.preventDefault();
    event.stopPropagation();

    const canceled = !dragOperation.status.initialized;
    const ownerDocument = getDocument(event.target);
    const ownerWindow = ownerDocument.defaultView;

    if (!canceled && ownerWindow) {
      const suppressClick = (clickEvent: MouseEvent) => {
        if (clickEvent.target === ownerDocument.body && clickEvent.detail > 0) {
          clickEvent.preventDefault();
          clickEvent.stopImmediatePropagation();
        }
      };

      ownerWindow.addEventListener('click', suppressClick, true);

      // Suppress the body-targeted click following a drop before it
      // reaches document-level outside-click handlers.
      ownerWindow.setTimeout(() => {
        ownerWindow.removeEventListener('click', suppressClick, true);
      }, 0);
    }

    try {
      // A pointerup can arrive before the scheduled frame. Consume the last
      // move once, so the normal drop drains its handlers and final placement.
      this.handleMove();
    } finally {
      this.cleanup();
      if (drag === dragOperation.controller) {
        actions.stop({event, canceled});
      }
    }
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.handleCancel(event);
    }
  }

  protected handleStart(source: Draggable, event: PointerEvent) {
    const {manager, initialCoordinates, controller} = this;

    if (
      !initialCoordinates ||
      !manager.dragOperation.status.idle ||
      event.defaultPrevented
    ) {
      return this.cleanup();
    }

    try {
      const drag = manager.actions.start({
        coordinates: initialCoordinates,
        event,
        source,
      });
      // A beforedragstart listener can abort activation before start returns.
      if (controller !== this.controller) return drag.abort();
      if (drag.signal.aborted) return this.cleanup();
      this.#drag = drag;
      drag.signal.addEventListener(
        'abort',
        () => {
          if (this.#drag === drag) this.cleanup();
        },
        {once: true}
      );
    } catch (error) {
      this.cleanup();
      throw error;
    }

    event.preventDefault();

    const ownerDocument = getDocument(event.target);
    const pointerCaptureTarget = ownerDocument.body;

    try {
      pointerCaptureTarget.setPointerCapture(event.pointerId);
    } catch {
      this.handleCancel(event);
      return;
    }

    const listenerTargets = isElement(event.target)
      ? [event.target, pointerCaptureTarget]
      : pointerCaptureTarget;

    const unbind = this.listeners.bind(listenerTargets, [
      {
        // Prevent scrolling on touch devices
        type: 'touchmove',
        listener: preventDefault,
        options: {
          passive: false,
        },
      },
      {
        // Prevent click events
        type: 'click',
        listener: preventDefault,
      },
      {
        type: 'contextmenu',
        listener: preventDefault,
      },
      {
        type: 'keydown',
        listener: this.handleKeyDown,
      },
    ]);

    this.#cleanup.add(unbind);

    // Flush the latest coordinates once the drag operation starts,
    // in case pointer moves were recorded while it was initializing.
    this.#cleanup.add(
      manager.monitor.addEventListener('dragstart', () => {
        if (this.latest.event) scheduler.schedule(this.handleMove);
      })
    );
  }

  protected handleCancel(event: Event) {
    // ActivationController clears activated before dispatching abort. Only
    // the drag returned to this sensor belongs to the canceled activation.
    if (this.#drag && this.#drag === this.manager.dragOperation.controller) {
      this.manager.actions.stop({event, canceled: true});
    }

    this.cleanup();
  }

  protected cleanup() {
    const {controller} = this;
    this.controller = undefined;
    this.#drag = undefined;

    if (controller) {
      // Releasing constraints must not cancel a drop draining accepted work.
      controller.signal.onabort = null;
      controller.abort();
    }

    this.latest = {
      event: undefined,
      coordinates: undefined,
    };
    this.#cleanup.forEach((cleanup) => cleanup());
    this.#cleanup.clear();
  }

  public destroy() {
    this.#drag?.abort();
    this.cleanup();
    this.listeners.clear();
  }

  static configure = configurator(PointerSensor);

  static defaults = defaults;
}

function isCapturedBySensor(event: Event) {
  return 'sensor' in event;
}

function preventDefault(event: Event) {
  event.preventDefault();
}

function noop() {}

const windows = new WeakMap<Window, number>();

function patchWindow(window: Window | null): CleanupFunction {
  if (!window) {
    return () => {};
  }

  const count = windows.get(window) ?? 0;

  if (count === 0) {
    window.addEventListener('touchmove', noop, {
      capture: false,
      passive: false,
    });
  }

  windows.set(window, count + 1);

  let released = false;

  return () => {
    if (released) {
      return;
    }

    released = true;

    const currentCount = windows.get(window) ?? 0;

    if (currentCount <= 1) {
      windows.delete(window);
      window.removeEventListener('touchmove', noop, {capture: false});
    } else {
      windows.set(window, currentCount - 1);
    }
  };
}
