import {sortableVerticalTests} from '../../stories-shared/tests/sortable-vertical.tests.ts';
import {expect, test} from '../../stories-shared/tests/fixtures.ts';

sortableVerticalTests({
  basicSetup: 'sortable-vertical-list--basic-setup',
  withDragHandle: 'sortable-vertical-list--with-drag-handle',
});

test('keeps the last committed order when the next drag is canceled', async ({
  dnd,
}) => {
  await dnd.goto('sortable-vertical-list--basic-setup');
  const firstThree = dnd.page.locator('.list > .item:nth-child(-n + 3)');
  const item = dnd.items.filter({hasText: /^1$/});

  await dnd.keyboard.pickup(item);
  await dnd.keyboard.move('down', 2);
  await dnd.keyboard.drop();
  await dnd.waitForDrop();
  await expect(firstThree).toHaveText(['2', '3', '1']);

  await dnd.keyboard.pickup(item);
  await dnd.keyboard.move('up');
  await dnd.keyboard.cancel();
  await dnd.waitForDrop();
  await expect(firstThree).toHaveText(['2', '3', '1']);

  await dnd.keyboard.pickup(item);
  await dnd.keyboard.move('up');
  await dnd.keyboard.drop();
  await dnd.waitForDrop();
  await expect(firstThree).toHaveText(['2', '1', '3']);
});
