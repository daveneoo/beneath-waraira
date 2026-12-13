/**
 * Zero-allocation object pool for particles, hitboxes, splashes, and transient combat effects.
 */
export class ObjectPool<T> {
  private readonly factory: () => T;
  private readonly resetFn: (item: T) => void;
  private readonly maxSize: number;
  private readonly freeList: T[] = [];
  private activeCount = 0;

  constructor(
    factory: () => T,
    resetFn: (item: T) => void,
    initialCapacity: number,
    maxSize: number = initialCapacity
  ) {
    this.factory = factory;
    this.resetFn = resetFn;
    this.maxSize = Math.max(initialCapacity, maxSize);

    for (let i = 0; i < initialCapacity; i += 1) {
      this.freeList.push(this.factory());
    }
  }

  public acquire(): T | null {
    const item = this.freeList.pop();
    if (item !== undefined) {
      this.activeCount += 1;
      return item;
    }

    if (this.activeCount < this.maxSize) {
      this.activeCount += 1;
      return this.factory();
    }

    return null;
  }

  public release(item: T): void {
    if (this.activeCount > 0) {
      this.activeCount -= 1;
    }
    this.resetFn(item);
    if (this.freeList.length < this.maxSize) {
      this.freeList.push(item);
    }
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public getAvailableCount(): number {
    return this.freeList.length;
  }

  public getCapacity(): number {
    return this.maxSize;
  }
}
