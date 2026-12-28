import {defineConfig} from 'tsup';

export default defineConfig({
  dts: true,
  outDir: './',
  external: [
    '@dnd-kit/abstract',
    '@dnd-kit/react',
    '@dnd-kit/dom',
    '@dnd-kit/state',
  ],
  format: ['esm', 'cjs'],
  sourcemap: true,
  // The extra Rollup pass strips the "use client" directives from the entry points.
  treeshake: false,
});
