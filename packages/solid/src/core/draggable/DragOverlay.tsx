import {Feedback} from '@dnd-kit/dom';
import {Show, createEffect, createSignal} from 'solid-js';
import {dynamic, type JSX, type ValidComponent} from '@solidjs/web';

import {DragDropContext} from '../context/context.ts';
import {useDragDropManager} from '../hooks/useDragDropManager.ts';
import {useDragOperation} from '../hooks/useDragOperation.ts';

import type {DragDropManager, Draggable, DropAnimation} from '@dnd-kit/dom';
import type {Data} from '@dnd-kit/abstract';

export interface DragOverlayProps<T extends Data, U extends Draggable<T>> {
  class?: string;
  children: JSX.Element | ((source: U) => JSX.Element);
  /**
   * Customize or disable the drop animation that plays when a drag operation ends.
   *
   * - `undefined` – use the default animation (250ms ease)
   * - `null` – disable the drop animation entirely
   * - `{duration, easing}` – customize the animation timing
   * - `(context) => Promise<void> | void` – provide a fully custom animation function
   */
  dropAnimation?: DropAnimation | null;
  style?: JSX.CSSProperties;
  tag?: ValidComponent;
  disabled?: boolean | ((source: U | null) => boolean);
}

export function DragOverlay<T extends Data, U extends Draggable<T>>(
  props: DragOverlayProps<T, U>
) {
  const [element, setElement] = createSignal<HTMLElement>();
  const manager = useDragDropManager();
  const patchedManager = createPatchedManager(manager);
  const dragOperation = useDragOperation();

  const source = () => dragOperation.source() as U | null;

  const isDisabled = () => {
    if (typeof props.disabled === 'function') {
      return props.disabled(source());
    }
    return props.disabled ?? false;
  };

  createEffect(source, (source) => {
    if (!source) {
      setElement(undefined);
    }
  });

  createEffect(
    () => ({
      isDisabled: isDisabled(),
      overlay: element(),
      dropAnimation: props.dropAnimation,
    }),
    ({isDisabled, overlay, dropAnimation}) => {
      if (!manager || isDisabled) return;

      const feedback = manager.plugins.find(
        (plugin): plugin is Feedback => plugin instanceof Feedback
      );
      if (!feedback) return;

      feedback.overlay = overlay;
      feedback.dropAnimation = dropAnimation;

      return () => {
        feedback.overlay = undefined;
        feedback.dropAnimation = undefined;
      };
    }
  );

  function renderChildren(source: U) {
    const {children} = props;
    return typeof children === 'function' ? children(source) : children;
  }

  const Tag = dynamic(() => props.tag || 'div');

  return (
    <DragDropContext value={patchedManager}>
      <Show when={!isDisabled() ? source() : undefined}>
        {(src) => (
          <Tag
            class={props.class}
            style={props.style}
            data-dnd-overlay
            ref={setElement}
          >
            {renderChildren(src())}
          </Tag>
        )}
      </Show>
    </DragDropContext>
  );
}

function createPatchedManager(manager: DragDropManager | null) {
  if (!manager) return null;

  const patchedRegistry = new Proxy(manager.registry, {
    get(target, property) {
      if (property === 'register' || property === 'unregister') {
        return noop;
      }
      return target[property as keyof typeof target];
    },
  });

  return new Proxy(manager, {
    get(target, property) {
      if (property === 'registry') {
        return patchedRegistry;
      }
      return target[property as keyof typeof target];
    },
  });
}

function noop() {
  return () => {};
}
