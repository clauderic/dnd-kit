import {
  Draggable as AbstractDraggable,
  Sensor,
  descriptor,
} from '@dnd-kit/abstract';
import type {Data, DraggableInput} from '@dnd-kit/abstract';
import {signal, type Signal} from '@dnd-kit/state';

import type {DragDropManager} from '../../manager/index.ts';
import type {Sensors} from '../../sensors/types.ts';

export interface Input<T extends Data = Data> extends DraggableInput<T> {
  handle?: Element;
  element?: Element;
  sensors?: Sensors;
}

// Instance-private fields would make the exported class nominal and reject
// compatible adapters built on AbstractDraggable.
const elements = new WeakMap<
  Draggable,
  {
    element: Signal<Element | undefined>;
    handle: Signal<Element | undefined>;
  }
>();

export class Draggable<T extends Data = Data> extends AbstractDraggable<
  T,
  DragDropManager
> {
  constructor(
    {element, effects = () => [], handle, ...input}: Input<T>,
    manager: DragDropManager | undefined
  ) {
    super(
      {
        effects: () => [
          ...effects(),
          () => {
            const {manager} = this;

            if (!manager) return;

            const sensors = this.sensors?.map(descriptor) ?? [
              ...manager.sensors,
            ];
            const unbindFunctions = sensors.map((entry) => {
              const sensorInstance =
                entry instanceof Sensor
                  ? entry
                  : (manager.registry.sensors.get(entry.plugin) ??
                    manager.registry.register(entry.plugin));
              const options =
                entry instanceof Sensor ? undefined : entry.options;

              const unbind = sensorInstance.bind(this, options);
              return unbind;
            });

            return function cleanup() {
              unbindFunctions.forEach((unbind) => unbind());
            };
          },
        ],
        ...input,
      },
      manager
    );

    elements.set(this, {element: signal<Element>(), handle: signal<Element>()});
    this.element = element;
    this.handle = handle;
  }

  public get handle() {
    return elements.get(this)!.handle.value;
  }

  public set handle(value: Element | undefined) {
    elements.get(this)!.handle.value = value;
  }

  public get element() {
    return elements.get(this)!.element.value;
  }

  public set element(value: Element | undefined) {
    elements.get(this)!.element.value = value;
  }
}

// Keep the published accessors enumerable for snapshots.
Object.defineProperties(Draggable.prototype, {
  handle: {enumerable: true},
  element: {enumerable: true},
});
