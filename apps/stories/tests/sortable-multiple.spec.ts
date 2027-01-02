import type {Page} from '@playwright/test';

import {test, expect} from '../../stories-shared/tests/fixtures.ts';

test.describe('Sortable multiple lists', () => {
  const columnItems = (page: Page, id: string) =>
    page.locator(`#storybook-root ul#${id}`).locator('.Item, .item');

  test.beforeEach(async ({dnd}) => {
    await dnd.goto('react-sortable-multiple-lists--example');
    await expect(dnd.items.first()).toBeVisible();
  });

  test('reorder items within a list with pointer', async ({dnd}) => {
    const columnA = columnItems(dnd.page, 'A');
    const first = columnA.nth(0);
    const third = columnA.nth(2);

    const firstText = await first.textContent();

    await dnd.pointer.drag(first, third);
    await dnd.waitForDrop();

    const newFirst = await columnA.nth(0).textContent();
    expect(newFirst).not.toBe(firstText);
  });

  test('move item from column A to column B with pointer', async ({dnd}) => {
    const columnA = columnItems(dnd.page, 'A');
    const columnB = columnItems(dnd.page, 'B');

    const countA = await columnA.count();
    const countB = await columnB.count();
    const firstA = columnA.nth(0);
    const firstB = columnB.nth(0);

    await dnd.pointer.drag(firstA, firstB);
    await dnd.waitForDrop();

    const newCountA = await columnA.count();
    const newCountB = await columnB.count();

    expect(newCountA).toBe(countA - 1);
    expect(newCountB).toBe(countB + 1);
  });

  test('reorder across the midpoint of a card in another list', async ({
    dnd,
  }) => {
    const columnB = columnItems(dnd.page, 'B');
    const source = columnItems(dnd.page, 'A').filter({hasText: /^A1$/});
    const target = columnB.filter({hasText: /^B1$/});

    await source.evaluate((item) => {
      item.style.minHeight = '42px';
      item.style.height = '42px';
    });
    await target.evaluate((item) => {
      item.style.height = '152px';
    });

    const sourceBox = await source.boundingBox();
    const targetBox = await target.boundingBox();

    if (!sourceBox || !targetBox) {
      throw new Error('Could not measure the sortable cards');
    }

    const mouse = dnd.page.mouse;
    const sourceX = sourceBox.x + sourceBox.width / 2;
    const targetX = targetBox.x + targetBox.width / 2;
    const sourceY = sourceBox.y + sourceBox.height / 2;
    const below = targetBox.y + targetBox.height * 0.8;
    const above = targetBox.y + targetBox.height * 0.2;

    await mouse.move(sourceX, sourceY);
    await mouse.down();
    await mouse.move(sourceX + 12, sourceY);
    await expect(dnd.dragging).toHaveCount(1);
    await mouse.move(sourceX + 12, below, {steps: 5});
    await mouse.move(targetX, below, {steps: 8});
    await expect(columnB.nth(0)).toHaveText('B1');
    await expect(columnB.nth(1)).toHaveText('A1');

    await mouse.move(targetX, above, {steps: 10});
    await expect(columnB.nth(0)).toHaveText('A1');
    await mouse.up();
    await dnd.waitForDrop();

    await expect(columnB).toHaveText([
      'A1',
      'B1',
      'B2',
      'B3',
      'B4',
      'B5',
      'B6',
    ]);
  });

  test('move item from column A to empty column D with pointer', async ({
    dnd,
  }) => {
    const columnA = columnItems(dnd.page, 'A');
    const columnD = dnd.page.locator('#storybook-root ul#D');

    const countA = await columnA.count();
    const firstA = columnA.nth(0);
    const columnDBox = await columnD.boundingBox();

    // Drag into the empty column D area
    const box = await firstA.boundingBox();
    await dnd.page.mouse.move(
      box!.x + box!.width / 2,
      box!.y + box!.height / 2
    );
    await dnd.page.mouse.down();
    await dnd.page.mouse.move(
      columnDBox!.x + columnDBox!.width / 2,
      columnDBox!.y + columnDBox!.height / 2,
      {steps: 30}
    );
    await dnd.page.mouse.up();
    await dnd.waitForDrop();

    const newCountA = await columnA.count();
    const countD = await columnItems(dnd.page, 'D').count();

    expect(newCountA).toBe(countA - 1);
    expect(countD).toBe(1);
  });

  test('cancel drag restores original order', async ({dnd}) => {
    const columnA = columnItems(dnd.page, 'A');
    const originalTexts = await columnA.allTextContents();

    const firstHandle = dnd.handles.nth(0);

    await dnd.keyboard.pickup(firstHandle);
    await dnd.keyboard.move('down', 2);
    await dnd.keyboard.cancel();
    await dnd.waitForDrop();

    const textsAfter = await columnA.allTextContents();
    expect(textsAfter).toEqual(originalTexts);
  });
});
