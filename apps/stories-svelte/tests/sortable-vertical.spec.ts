import {sortableVerticalTests} from '../../stories-shared/tests/sortable-vertical.tests.ts';

sortableVerticalTests({
  movesOnDragOver: true,
  basicSetup: 'sortable-vertical-list--basic-setup',
  withDragHandle: 'sortable-vertical-list--with-drag-handle',
});
