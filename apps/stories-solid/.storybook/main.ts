import {readFileSync} from 'fs';
import {join} from 'path';
import {transform} from '@solidjs/compiler';
import {mergeConfig, type UserConfig} from 'vite';

const sharedPreviewHead = readFileSync(
  join(__dirname, '..', '..', 'stories-shared', 'preview-head.html'),
  'utf-8'
);

export default {
  previewHead: (head: string) => `${sharedPreviewHead}\n${head}`,
  stories: ['../stories/**/*.stories.tsx'],

  addons: [
    '@storybook/addon-links',
    '@vueless/storybook-dark-mode',
    '@dnd-kit/storybook-addon-codesandbox',
  ],

  framework: '@storybook/html-vite',

  async viteFinal(config: UserConfig) {
    return mergeConfig(config, {
      // Storybook 9's Solid preset targets Solid 1. Compile TSX before
      // Vite strips the types, leaving ?raw imports intact for CodeSandbox.
      plugins: [
        {
          name: 'solid',
          enforce: 'pre',
          transform(code: string, filename: string) {
            if (!filename.endsWith('.tsx')) return;
            return transform(code, {filename, sourceMap: true});
          },
        },
      ],
      define: {
        'process.env': {},
      },
      optimizeDeps: {
        exclude: ['@dnd-kit/*'],
      },
    });
  },
};
