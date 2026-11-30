import {describe, expect, it, jest} from 'bun:test';
import {DragDropManager, Sensor} from '@dnd-kit/abstract';

import {Draggable} from '../src/core/entities/index.ts';
import type {DragDropManager as DomDragDropManager} from '../src/core/manager/index.ts';

function createSensor() {
  const unbind = jest.fn();
  const bind = jest.fn(() => unbind);

  class TestSensor extends Sensor<any, any> {
    public bind = bind;
  }

  return {TestSensor, bind, unbind};
}

describe('Draggable sensors', () => {
  it('binds the new sensors when they change', () => {
    const manager = new DragDropManager() as unknown as DomDragDropManager;
    const first = createSensor();
    const second = createSensor();

    const draggable = new Draggable(
      {id: 'draggable', register: false, sensors: [first.TestSensor]},
      manager
    );
    draggable.register();

    expect(first.bind).toHaveBeenCalledTimes(1);

    draggable.sensors = [second.TestSensor];

    expect(first.unbind).toHaveBeenCalledTimes(1);
    expect(second.bind).toHaveBeenCalledTimes(1);

    draggable.destroy();
    manager.destroy();
  });
});
