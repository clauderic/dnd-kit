// Build the packages first. Run each revision in its own process to avoid
// sharing JIT state between implementations.
import {gzipSync} from 'node:zlib';
import {buildSync, version} from 'esbuild';
import {DragDropManager, Draggable, Droppable} from '@dnd-kit/abstract';
import {defaultCollisionDetection} from '@dnd-kit/collision';
import {Rectangle} from '@dnd-kit/geometry';

const entries = {
  abstract:
    'export {DragDropManager, Draggable, Droppable} from "@dnd-kit/abstract"',
  dom: 'export {DragDropManager, Draggable, Droppable} from "@dnd-kit/dom"',
  sortable:
    'export {DragDropManager} from "@dnd-kit/dom"; export {Sortable} from "@dnd-kit/dom/sortable"',
  react:
    'export {DragDropProvider, useDraggable, useDroppable} from "@dnd-kit/react"',
  reactSortable:
    'export {DragDropProvider} from "@dnd-kit/react"; export {useSortable} from "@dnd-kit/react/sortable"',
};

console.log(process.version, 'esbuild', version);
for (const [entry, contents] of Object.entries(entries)) {
  const output = buildSync({
    stdin: {contents, resolveDir: process.cwd()},
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2020',
    minify: true,
    write: false,
    external: ['react', 'react-dom'],
  }).outputFiles[0].contents;
  console.log(entry, {
    minified: output.length,
    gzip: gzipSync(output, {level: 9}).length,
  });
}

async function measure(label: string, run: () => void | Promise<void>) {
  const times: number[] = [];
  for (let sample = 0; sample < 12; sample++) {
    const start = performance.now();
    await run();
    if (sample >= 3) times.push(performance.now() - start);
  }
  console.log(label, times.sort((a, b) => a - b)[4].toFixed(2), 'ms median');
}

const manager = new DragDropManager();
const source = new Draggable({id: 'source', register: false}, manager);
source.register();
manager.collisionObserver.disable();
manager.monitor.addEventListener('dragmove', () => {});
manager.actions.start({source, coordinates: {x: 0, y: 0}});
await manager.renderer.rendering;

await measure('20,000 absolute moves', async () => {
  for (let x = 0; x < 20_000; x++) {
    manager.actions.move({to: {x, y: 0}});
    await Promise.resolve();
  }
});

const {dragOperation} = manager;
dragOperation.position.reset({x: 11, y: 11});
dragOperation.shape = new Rectangle(0.5, 0.5, 24.9, 24.9);
dragOperation.position.current = {x: 10, y: 10};
const inputs = Array.from({length: 256}, (_, id) => {
  const droppable = new Droppable(
    {id, register: false, collisionDetector: defaultCollisionDetection},
    manager
  );
  droppable.shape = new Rectangle(
    (id % 16) * 20.5,
    Math.floor(id / 16) * 20.5,
    20.5,
    20.5
  );
  return {dragOperation, droppable};
});

await measure('200,000 default detector calls on a 16 by 16 grid', () => {
  let hits = 0;
  for (let i = 0; i < 200_000; i++) {
    if (defaultCollisionDetection(inputs[i % inputs.length])) hits++;
  }
  if (hits !== 3128) throw new Error(`Unexpected hit count ${hits}`);
});
manager.destroy();
