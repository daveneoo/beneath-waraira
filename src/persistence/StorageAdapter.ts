export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): boolean;
  removeItem(key: string): void;
}

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  public getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  public setItem(key: string, value: string): boolean {
    this.store.set(key, value);
    return true;
  }

  public removeItem(key: string): void {
    this.store.delete(key);
  }

  public clear(): void {
    this.store.clear();
  }
}

export class WebLocalStorageAdapter implements StorageAdapter {
  private readonly fallback = new MemoryStorageAdapter();

  private getNativeStorage(): Storage | null {
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        return globalThis.localStorage;
      }
      return null;
    } catch {
      return null;
    }
  }

  public getItem(key: string): string | null {
    const storage = this.getNativeStorage();
    if (!storage) {
      return this.fallback.getItem(key);
    }
    try {
      return storage.getItem(key);
    } catch {
      return this.fallback.getItem(key);
    }
  }

  public setItem(key: string, value: string): boolean {
    const storage = this.getNativeStorage();
    if (!storage) {
      return this.fallback.setItem(key, value);
    }
    try {
      storage.setItem(key, value);
      return true;
    } catch {
      return this.fallback.setItem(key, value);
    }
  }

  public removeItem(key: string): void {
    const storage = this.getNativeStorage();
    if (!storage) {
      this.fallback.removeItem(key);
      return;
    }
    try {
      storage.removeItem(key);
    } catch {
      this.fallback.removeItem(key);
    }
  }
}

export function createDefaultStorageAdapter(): StorageAdapter {
  return new WebLocalStorageAdapter();
}
