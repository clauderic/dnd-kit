import {DragDropProvider, DragOverlay, useDraggable} from '@dnd-kit/solid';

function Draggable() {
  const {isDragging, ref} = useDraggable({id: 'draggable'});

  return (
    <button ref={ref} class="btn" style={{opacity: isDragging() ? 0.4 : 1}}>
      draggable
    </button>
  );
}

export default function App() {
  return (
    <DragDropProvider>
      <Draggable />
      <DragOverlay tag="span" class="btn">
        {(source) => source.id}
      </DragOverlay>
    </DragDropProvider>
  );
}
