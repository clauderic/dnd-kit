import {afterEach, describe, expect, it, spyOn} from 'bun:test';

import {
  Cursor,
  DragDropManager,
  PreventSelection,
  StyleInjector,
  type DragDropManagerInput,
} from '../src/core/index.ts';

const managers: DragDropManager[] = [];

afterEach(() => {
  for (const manager of managers.splice(0)) {
    manager.destroy();
  }
});

function createManager(plugins: DragDropManagerInput['plugins']) {
  const registered: string[] = [];
  const unregistered: string[] = [];
  const spy = spyOn(StyleInjector.prototype, 'register').mockImplementation(
    (cssRules: string) => {
      registered.push(cssRules);
      return () => {
        unregistered.push(cssRules);
      };
    }
  );

  try {
    const manager = new DragDropManager({plugins, sensors: []});
    managers.push(manager);
    return {manager, registered, unregistered};
  } finally {
    spy.mockRestore();
  }
}

describe('Cursor and PreventSelection selector option', () => {
  it('defaults both plugins to the universal selector', () => {
    const {registered} = createManager([Cursor, PreventSelection]);

    expect(registered).toEqual([
      '* { cursor: grabbing !important; }',
      '* { user-select: none !important; -webkit-user-select: none !important; }',
    ]);
  });

  it('scopes injected CSS rules to the configured selector and cleans up on destroy', () => {
    const selector = '.board, .board *';
    const {manager, registered, unregistered} = createManager([
      Cursor.configure({cursor: 'move', selector}),
      PreventSelection.configure({selector}),
    ]);

    expect(registered).toEqual([
      '.board, .board * { cursor: move !important; }',
      '.board, .board * { user-select: none !important; -webkit-user-select: none !important; }',
    ]);

    manager.destroy();

    expect(unregistered).toEqual(registered);
  });

  it('overrides default plugins when configured via the defaults callback', () => {
    const selector = '[data-board], [data-board] *';
    const {registered} = createManager((defaults) => [
      ...defaults.filter(
        (plugin) => plugin === Cursor || plugin === PreventSelection
      ),
      Cursor.configure({selector}),
      PreventSelection.configure({selector}),
    ]);

    expect(registered).toEqual([
      '[data-board], [data-board] * { cursor: grabbing !important; }',
      '[data-board], [data-board] * { user-select: none !important; -webkit-user-select: none !important; }',
    ]);
  });
});
