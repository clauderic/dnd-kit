import {svelte} from '@sveltejs/vite-plugin-svelte';
import {droppablePriorityTests} from '../../stories-shared/tests/droppable-priority.tests.ts';
import {fixtureBundle} from '../../stories-shared/tests/fixtureBundle.ts';

droppablePriorityTests(() =>
  fixtureBundle(new URL('./fixtures/droppable-priority.ts', import.meta.url), [
    svelte({configFile: false, compilerOptions: {dev: true}}),
  ])
);
