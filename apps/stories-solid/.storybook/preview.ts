import '@dnd-kit/stories-shared/register';
import {renderToCanvas} from './solid';
import {withCodeSandbox} from '@dnd-kit/storybook-addon-codesandbox/decorator-dom';

const preview = {
  renderToCanvas,
  decorators: [withCodeSandbox],
  parameters: {
    codesandbox: {
      files: {
        'index.html': [
          '<!DOCTYPE html>',
          '<html>',
          '<head>',
          '  <title>Solid Demo</title>',
          '  <meta charset="UTF-8" />',
          '</head>',
          '<body>',
          '  <div id="app"></div>',
          '  <script src="src/index.js"></script>',
          '</body>',
          '</html>',
        ].join('\n'),
        'src/index.js': [
          "import './styles.css';",
          "import {render} from '@solidjs/web';",
          "import App from './App';",
          "",
          "render(App, document.getElementById('app'));",
        ].join('\n'),
        '.babelrc': JSON.stringify(
          {plugins: ['@solidjs/babel-plugin']},
          null,
          2
        ),
        'tsconfig.json': JSON.stringify(
          {
            compilerOptions: {
              jsx: 'preserve',
              jsxImportSource: '@solidjs/web',
              noEmit: true,
            },
          },
          null,
          2
        ),
        'package.json': JSON.stringify(
          {
            name: 'dnd-kit-sandbox',
            main: 'index.html',
            dependencies: {
              '@dnd-kit/abstract': 'beta',
              '@dnd-kit/dom': 'beta',
              '@dnd-kit/solid': 'beta',
              '@dnd-kit/helpers': 'beta',
              '@dnd-kit/collision': 'beta',
              '@solidjs/web': '^2.0.3',
              'solid-js': '^2.0.3',
              '@babel/core': '^7.23.3',
              '@solidjs/babel-plugin': '^2.0.2',
              // CodeSandbox resolves the Babel plugin's optional peer eagerly.
              '@tsrx/core': '0.1.63',
            },
            devDependencies: {
              'parcel-bundler': '^1.6.1',
              typescript: '^5.7.3',
            },
          },
          null,
          2
        ),
      },
      mainFile: 'src/App.tsx',
    },
    darkMode: {
      stylePreview: true,
    },
    options: {
      storySort: {
        order: [
          'Draggable',
          [
            'Basic setup',
            'Drag handles',
            'Drag overlay',
          ],
          'Droppable',
          'Sortable',
          [
            'Vertical list',
            'Horizontal list',
            'Grid',
            'Multiple lists',
          ],
        ],
      },
    },
  },
};

export default preview;
