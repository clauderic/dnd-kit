import {Plugin, configurator} from '@dnd-kit/abstract';
import {effect} from '@dnd-kit/state';

import {DragDropManager} from '../../manager/index.ts';
import {StyleInjector} from '../stylesheet/StyleInjector.ts';

export interface PreventSelectionOptions {
  /**
   * CSS selector for elements that receive the `user-select` rule.
   * @default '*'
   */
  selector?: string;
}

export class PreventSelection extends Plugin<
  DragDropManager,
  PreventSelectionOptions
> {
  constructor(
    public manager: DragDropManager,
    options?: PreventSelectionOptions
  ) {
    super(manager, options);

    const {selector = '*'} = options ?? {};
    const styleInjector = manager.registry.plugins.get(
      StyleInjector as any
    ) as StyleInjector | undefined;

    const unregisterStyles = styleInjector?.register(
      `${selector} { user-select: none !important; -webkit-user-select: none !important; }`
    );

    this.destroy = effect(() => {
      const {dragOperation} = this.manager;

      if (dragOperation.status.initialized) {
        removeSelection();
        document.addEventListener('selectionchange', removeSelection, {
          capture: true,
        });

        return () => {
          document.removeEventListener('selectionchange', removeSelection, {
            capture: true,
          });
        };
      }
    });

    if (unregisterStyles) {
      const originalDestroy = this.destroy.bind(this);
      this.destroy = () => {
        unregisterStyles();
        originalDestroy();
      };
    }
  }

  static configure = configurator(PreventSelection);
}

function removeSelection() {
  document.getSelection()?.removeAllRanges();
}
