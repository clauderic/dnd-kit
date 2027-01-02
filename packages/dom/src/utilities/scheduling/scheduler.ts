type Callback = () => void;

export class Scheduler<T extends (callback: Callback) => any> {
  constructor(private scheduler: T) {}

  private tasks: Set<() => void> = new Set();
  private resolvers: Callback[] = [];

  public schedule(task: () => void): Promise<void> {
    this.tasks.add(task);

    // The fallback scheduler can flush before schedule() returns.
    const completion = new Promise<void>((resolve) =>
      this.resolvers.push(resolve)
    );

    if (this.resolvers.length === 1) {
      this.scheduler(this.flush);
    }

    return completion;
  }

  public flush = () => {
    const {tasks, resolvers} = this;

    this.tasks = new Set();
    this.resolvers = [];

    // Managers share a frame. Settle every command before surfacing the
    // first error through flush(), even if a caller ignores its promise.
    let failure: {error: unknown} | undefined;
    for (const task of tasks) {
      try {
        task();
      } catch (error) {
        failure ??= {error};
      }
    }

    for (const resolve of resolvers) {
      resolve();
    }
    if (failure) throw failure.error;
  };
}

export const scheduler = new Scheduler((callback) => {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(callback);
  } else {
    callback();
  }
});
