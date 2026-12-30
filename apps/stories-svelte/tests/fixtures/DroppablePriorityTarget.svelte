<script lang="ts">
  import {createDroppable} from '@dnd-kit/svelte';

  let {priority, register} = $props();
  const {droppable} = createDroppable({
    id: 'target',
    get collisionPriority() {
      return priority;
    },
  });

  register(droppable);
</script>
