import {expect, test} from '@playwright/test';
import {fixtureBundle} from '../../stories-shared/tests/fixtureBundle.ts';
import type {} from './fixtures/provider.ts';

test.beforeEach(async ({page}) => {
  const content = await fixtureBundle(
    new URL('./fixtures/provider.ts', import.meta.url)
  );
  await page.addScriptTag({content});
});

test('updates provider options and listeners without remounting children', async ({
  page,
}) => {
  const result = await page.evaluate(() => window.testProvider());
  expect(result).toEqual({
    mounts: 1,
    moved: true,
    settled: true,
    sameManager: true,
    registered: true,
    configured: true,
    before: ['old monitor', 'old provider'],
    after: ['new monitor', 'new provider'],
    disposed: [],
    unregistered: true,
  });
});

test('updates and clears reactive element inputs', async ({page}) => {
  const result = await page.evaluate(() => window.testElementInputs());
  expect(result).toEqual({initial: true, updated: true, cleared: true});
});

test('tracks signals inside stable sortable options', async ({page}) => {
  const result = await page.evaluate(() => window.testSortableOptions());
  expect(result).toEqual({
    dragDisabled: true,
    dropDisabled: true,
    updatedDuration: 400,
    feedback: 'clone',
    keepsDefaults: true,
  });
});
