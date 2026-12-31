import {CorePlugin} from '@dnd-kit/abstract';
import {computed, deepEqual, signal} from '@dnd-kit/state';
import {
  canScroll,
  detectScrollIntent,
  getScrollableAncestors,
  getElementFromPoint,
  getScrollPosition,
  ScrollDirection,
  scheduler,
  isKeyboardEvent,
  getDocument,
  getRoot,
} from '@dnd-kit/dom/utilities';
import {Axes, type Axis, type Coordinates} from '@dnd-kit/geometry';

import type {DragDropManager} from '../../manager/index.ts';

import {ScrollIntentTracker} from './ScrollIntent.ts';

export interface ScrollOptions {
  acceleration?: number;
  threshold?: Record<Axis, number>;
}

export class Scroller extends CorePlugin<DragDropManager> {
  public getScrollableElements: () => Set<Element> | null;

  private scrollIntentTracker: ScrollIntentTracker;

  #autoScrolling = signal(false);

  public get autoScrolling() {
    return this.#autoScrolling.value;
  }

  public set autoScrolling(value: boolean) {
    this.#autoScrolling.value = value;
  }

  constructor(manager: DragDropManager) {
    super(manager);

    let previousElementFromPoint: Element | null = null;
    let previousScrollableElements: Set<Element> | null = null;
    const elementFromPoint = computed(() => {
      const {position, source} = manager.dragOperation;

      if (!position) {
        return null;
      }

      const element = getElementFromPoint(
        getRoot(source?.element),
        position.current
      );

      if (element) {
        previousElementFromPoint = element;
      }

      return element ?? previousElementFromPoint;
    });
    const scrollableElements = computed(() => {
      const element = elementFromPoint.value;
      const {documentElement} = getDocument(element);

      if (!element || element === documentElement) {
        const {target} = manager.dragOperation;
        const targetElement = target?.element;

        if (targetElement) {
          const elements = getScrollableAncestors(targetElement, {
            excludeElement: false,
          });
          previousScrollableElements = elements;

          return elements;
        }
      }

      if (element) {
        const elements = getScrollableAncestors(element, {
          excludeElement: false,
        });

        if (
          this.autoScrolling &&
          previousScrollableElements &&
          elements.size < previousScrollableElements?.size
        ) {
          return previousScrollableElements;
        }

        previousScrollableElements = elements;

        return elements;
      }

      previousScrollableElements = null;

      return null;
    }, deepEqual);

    this.getScrollableElements = () => {
      return scrollableElements.value;
    };

    this.scrollIntentTracker = new ScrollIntentTracker(manager);

    const removeMove = manager.monitor.addEventListener('dragmove', (event) => {
      if (
        this.disabled ||
        event.defaultPrevented ||
        !isKeyboardEvent(manager.dragOperation.activatorEvent) ||
        !event.by
      ) {
        return;
      }

      // Prevent the move event if we can scroll to the new coordinates
      if (this.scroll({by: event.by})) {
        event.preventDefault();
        // A later scroll can coalesce automatic steps, but must not replace
        // an accepted keyboard command. The fallback scheduler runs inline.
        const meta = this.#meta;
        if (meta?.state === 'queued') meta.state = 'accepted';
        return meta?.completion;
      }
    });

    const reset = () => {
      this.#meta = undefined;
      previousElementFromPoint = null;
      previousScrollableElements = null;
      this.autoScrolling = false;
    };
    const removeEnd = manager.monitor.addEventListener('dragend', reset);

    this.destroy = () => {
      removeMove();
      removeEnd();
      this.scrollIntentTracker.destroy();
      super.destroy();
      reset();
    };
  }

  #meta?: {
    state: 'queued' | 'accepted' | 'applied';
    element: Element;
    by: Coordinates;
    completion?: Promise<void>;
  };

  #scroll = () => {
    // A request made during a flush can schedule this callback for the next
    // frame while the current frame still contains it.
    if (!this.#meta || this.#meta.state === 'applied') {
      return;
    }

    const {element, by} = this.#meta;
    this.#meta.state = 'applied';

    // Drag scrolling is already stepped per frame. Do not start a CSS smooth
    // scroll that the next frame would immediately replace.
    element.scrollBy({left: by.x, top: by.y, behavior: 'instant'});
  };

  public scroll = (
    options?: {by: Coordinates},
    scrollOptions?: ScrollOptions
  ): boolean => {
    if (
      this.disabled ||
      this.#meta?.state === 'accepted' ||
      this.manager.dragOperation.controller?.signal.aborted
    ) {
      return false;
    }

    const elements = this.getScrollableElements();

    if (!elements) {
      this.#meta = undefined;
      return false;
    }

    const {position} = this.manager.dragOperation;
    const currentPosition = position?.current;

    if (currentPosition) {
      const {by} = options ?? {};
      const intent = by
        ? {
            x: getScrollIntent(by.x),
            y: getScrollIntent(by.y),
          }
        : undefined;
      const scrollIntent = intent
        ? undefined
        : this.scrollIntentTracker.current;

      if (scrollIntent?.isLocked()) {
        return false;
      }

      for (const scrollableElement of elements) {
        const scrollPosition = getScrollPosition(scrollableElement);
        const elementCanScroll = canScroll(
          scrollableElement,
          by,
          scrollPosition
        );

        if (elementCanScroll.x || elementCanScroll.y) {
          const {speed, direction} = detectScrollIntent(
            scrollableElement,
            currentPosition,
            intent,
            scrollOptions?.acceleration,
            scrollOptions?.threshold,
            undefined,
            scrollPosition
          );

          if (scrollIntent) {
            for (const axis of Axes) {
              if (scrollIntent[axis].isLocked(direction[axis])) {
                speed[axis] = 0;
                direction[axis] = 0;
              }
            }
          }

          if (direction.x || direction.y) {
            const {x, y} = by ?? direction;
            const scrollLeftBy = x * speed.x;
            const scrollTopBy = y * speed.y;

            if (scrollLeftBy || scrollTopBy) {
              const previousScrollBy = this.#meta?.by;

              if (this.autoScrolling && previousScrollBy) {
                const scrollIntentMismatch =
                  (previousScrollBy.x && !scrollLeftBy) ||
                  (previousScrollBy.y && !scrollTopBy);

                if (scrollIntentMismatch) continue;
              }

              this.#meta = {
                state: 'queued',
                element: scrollableElement,
                by: {
                  x: scrollLeftBy,
                  y: scrollTopBy,
                },
              };

              this.#meta.completion = scheduler.schedule(this.#scroll);

              return true;
            }
          }
        }
      }
    }

    this.#meta = undefined;
    return false;
  };
}

Object.defineProperty(Scroller.prototype, 'autoScrolling', {enumerable: true});

function getScrollIntent(value: number) {
  if (value > 0) {
    return ScrollDirection.Forward;
  }

  if (value < 0) {
    return ScrollDirection.Reverse;
  }

  return ScrollDirection.Idle;
}
