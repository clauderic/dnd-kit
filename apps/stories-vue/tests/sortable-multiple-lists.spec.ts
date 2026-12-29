import {test, expect} from '../../stories-shared/tests/fixtures.ts';

test('canceling a drag keeps the last cross-list move', async ({dnd}) => {
  await dnd.goto('sortable-multiple-lists--basic-setup');
  const item = dnd.items.filter({hasText: 'A1'});
  const target = dnd.items.filter({hasText: 'B2'});

  await expect(item).toBeVisible();
  await dnd.pointer.drag(item, target);
  await dnd.waitForDrop();
  await expect(item).toHaveAttribute('data-accent-color', 'B');

  await dnd.keyboard.pickup(item.locator('.handle'));
  await dnd.keyboard.cancel();
  await dnd.waitForDrop();
  await expect(item).toHaveAttribute('data-accent-color', 'B');
});
