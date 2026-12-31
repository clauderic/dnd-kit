import {Plugin, configurator} from '@dnd-kit/abstract';

import {DragDropManager} from '../../manager/index.ts';
import {StyleInjector} from '../stylesheet/StyleInjector.ts';

export interface CursorPluginOptions {
  /**
   * The CSS cursor value to apply during drag operations.
   * @default 'grabbing'
   */
  cursor?: string;
  /**
   * CSS selector for elements that receive the cursor rule.
   * @default '*'
   */
  selector?: string;
}

export class Cursor extends Plugin<DragDropManager, CursorPluginOptions> {
  constructor(
    public manager: DragDropManager,
    options?: CursorPluginOptions
  ) {
    super(manager, options);

    const {cursor = 'grabbing', selector = '*'} = options ?? {};
    const styleInjector = manager.registry.plugins.get(
      StyleInjector as any
    ) as StyleInjector | undefined;

    const unregisterStyles = styleInjector?.register(
      `${selector} { cursor: ${cursor} !important; }`
    );

    if (unregisterStyles) {
      const originalDestroy = this.destroy.bind(this);
      this.destroy = () => {
        unregisterStyles();
        originalDestroy();
      };
    }
  }

  static configure = configurator(Cursor);
}
