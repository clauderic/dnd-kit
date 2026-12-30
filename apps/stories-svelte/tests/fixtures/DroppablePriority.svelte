<script lang="ts">
  import {DragDropProvider} from '@dnd-kit/svelte';
  import DroppablePriorityTarget from './DroppablePriorityTarget.svelte';

  let {priority: initialPriority, register} = $props();
  let priority = $state(initialPriority);

  export function setPriority(value: number | undefined) {
    priority = value;
  }
</script>

<DragDropProvider>
  <DroppablePriorityTarget {priority} {register} />
</DragDropProvider>
