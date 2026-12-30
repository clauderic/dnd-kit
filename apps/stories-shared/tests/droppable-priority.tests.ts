import {expect, test} from '@playwright/test';
import type {} from './fixtures/droppable-priority.ts';

export function droppablePriorityTests(buildFixture: () => Promise<string>) {
  test('keeps the collision priority of a droppable in sync', async ({
    page,
  }) => {
    await page.goto('about:blank');
    await page.addScriptTag({content: await buildFixture()});

    const priorities = await page.evaluate(async () => {
      const target = window.mountDroppable(1);
      const values = [target.priority];

      for (const priority of [2, undefined, 0]) {
        await target.setPriority(priority);
        values.push(target.priority);
      }

      return values.map(String);
    });

    expect(priorities).toEqual(['1', '2', 'undefined', '0']);
  });
}
