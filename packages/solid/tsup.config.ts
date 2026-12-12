import {readFile} from 'node:fs/promises';
import {transform} from '@solidjs/compiler';
import {defineConfig} from 'tsup';

export default defineConfig((options) => ({
  dts: true,
  outDir: './',
  external: [
    '@dnd-kit/abstract',
    '@dnd-kit/solid',
    '@dnd-kit/dom',
    '@dnd-kit/state',
  ],
  format: ['esm', 'cjs'],
  sourcemap: true,
  treeshake: !options.watch,
  esbuildPlugins: [
    {
      name: 'solid',
      setup(build) {
        build.onLoad({filter: /\.tsx$/}, async ({path}) => {
          const {code, map} = transform(await readFile(path, 'utf8'), {
            filename: path,
            sourceMap: true,
          });

          // esbuild consumes inline source maps when it strips TypeScript.
          const sourceMap = map
            ? '\n//# sourceMappingURL=data:application/json;base64,' +
              Buffer.from(map).toString('base64')
            : '';
          return {contents: code + sourceMap, loader: 'ts'};
        });
      },
    },
  ],
}));
