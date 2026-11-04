export class QueueFullError extends Error {
  constructor() {
    super('Event queue is full.');
    this.name = 'QueueFullError';
  }
}

interface QueueTask<T> {
  run: () => T | Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}

export class SerialEventQueue {
  private readonly tasks: QueueTask<unknown>[] = [];
  private running = false;

  constructor(private readonly maxPending = 500) {}

  get depth(): number {
    return this.tasks.length + (this.running ? 1 : 0);
  }

  enqueue<T>(run: () => T | Promise<T>): Promise<T> {
    if (this.depth >= this.maxPending) {
      return Promise.reject(new QueueFullError());
    }

    return new Promise<T>((resolve, reject) => {
      this.tasks.push({ run, resolve, reject } as QueueTask<unknown>);
      void this.drain();
    });
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    const task = this.tasks.shift();
    if (!task) return;

    this.running = true;
    try {
      const value = await task.run();
      task.resolve(value);
    } catch (error) {
      task.reject(error);
    } finally {
      this.running = false;
      void this.drain();
    }
  }
}
