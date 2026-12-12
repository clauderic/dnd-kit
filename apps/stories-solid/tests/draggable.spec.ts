import {draggableTests} from '../../stories-shared/tests/draggable.tests.ts';
import {expect, test} from '../../stories-shared/tests/fixtures.ts';

draggableTests({
  example: 'draggable-basic-setup--example',
  dragHandle: 'draggable-drag-handles--example',
});

test('mounts and clears a custom drag overlay on cancel and drop', async ({
  dnd,
}) => {
  await dnd.goto('draggable-drag-overlay--example');
  const source = dnd.page.getByRole('button', {name: 'draggable'});
  const overlay = dnd.page.locator('span[data-dnd-overlay]');

  await expect(source).toBeVisible();
  await expect(overlay).toHaveCount(0);
  for (const finish of [dnd.keyboard.cancel, dnd.keyboard.drop]) {
    await dnd.keyboard.pickup(source);
    await expect(overlay).toHaveText('draggable');
    await expect(overlay).toHaveAttribute('data-dnd-dragging', 'true');
    await finish();
    await dnd.waitForDrop();
    await expect(overlay).toHaveCount(0);
  }
});
