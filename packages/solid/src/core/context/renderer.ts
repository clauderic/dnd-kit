import {createEffect, createSignal, onCleanup} from 'solid-js';

import type {DragDropManager} from '@dnd-kit/dom';

type Renderer = DragDropManager['renderer'];

export function useRenderer(): {
  renderer: Renderer;
  trackRendering: (callback: () => void) => void;
} {
  const [transitionCount, setTransitionCount] = createSignal(0);
  let rendering: Promise<void> | null = null;
  let resolver: (() => void) | null = null;

  function finishRendering() {
    resolver?.();
    resolver = null;
    rendering = null;
  }

  createEffect(transitionCount, finishRendering);
  // A provider can unmount before Solid commits the pending update.
  onCleanup(finishRendering);

  return {
    renderer: {
      get rendering() {
        return rendering ?? Promise.resolve();
      },
    },
    trackRendering(callback: () => void) {
      if (!rendering) {
        rendering = new Promise<void>((resolve) => {
          resolver = resolve;
        });
      }

      try {
        callback();
      } finally {
        setTransitionCount((c) => c + 1);
      }
    },
  };
}
