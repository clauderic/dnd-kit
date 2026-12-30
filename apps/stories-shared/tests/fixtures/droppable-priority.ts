export interface DroppablePriorityFixture {
  readonly priority: number | undefined;
  setPriority(priority: number | undefined): Promise<unknown>;
}

declare global {
  interface Window {
    mountDroppable(priority: number | undefined): DroppablePriorityFixture;
  }
}
