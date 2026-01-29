// server/agents/kvStorage.ts - Key-Value Storage Wrapper
// This provides simple get/set methods for monitoring without modifying main storage.ts

interface KVStorageResult {
  key: string;
  value: string;
  shared?: boolean;
}

class KeyValueStorage {
  private memoryCache: Map<string, string> = new Map();
  private sharedCache: Map<string, string> = new Map();

  /**
   * Get a value by key
   * @param key - Storage key
   * @param shared - Whether this is shared storage (default: false)
   */
  async get(key: string, shared: boolean = false): Promise<KVStorageResult | null> {
    try {
      const cache = shared ? this.sharedCache : this.memoryCache;
      const value = cache.get(key);
      
      if (value === undefined) {
        throw new Error(`Key not found: ${key}`);
      }

      return {
        key,
        value,
        shared
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Set a value by key
   * @param key - Storage key
   * @param value - Value to store (must be string)
   * @param shared - Whether this is shared storage (default: false)
   */
  async set(key: string, value: string, shared: boolean = false): Promise<KVStorageResult | null> {
    try {
      const cache = shared ? this.sharedCache : this.memoryCache;
      cache.set(key, value);

      return {
        key,
        value,
        shared
      };
    } catch (error) {
      console.error(`[KVStorage] Failed to set ${key}:`, error);
      return null;
    }
  }

  /**
   * Delete a value by key
   * @param key - Storage key
   * @param shared - Whether this is shared storage (default: false)
   */
  async delete(key: string, shared: boolean = false): Promise<{ key: string; deleted: boolean; shared: boolean } | null> {
    try {
      const cache = shared ? this.sharedCache : this.memoryCache;
      const deleted = cache.delete(key);

      return {
        key,
        deleted,
        shared
      };
    } catch (error) {
      console.error(`[KVStorage] Failed to delete ${key}:`, error);
      return null;
    }
  }

  /**
   * List keys with optional prefix
   * @param prefix - Optional prefix to filter keys
   * @param shared - Whether to list shared storage (default: false)
   */
  async list(prefix?: string, shared: boolean = false): Promise<{ keys: string[]; prefix?: string; shared: boolean } | null> {
    try {
      const cache = shared ? this.sharedCache : this.memoryCache;
      let keys = Array.from(cache.keys());

      if (prefix) {
        keys = keys.filter(k => k.startsWith(prefix));
      }

      return {
        keys,
        prefix,
        shared
      };
    } catch (error) {
      console.error(`[KVStorage] Failed to list keys:`, error);
      return null;
    }
  }

  /**
   * Clear all data (useful for testing)
   */
  async clear(shared: boolean = false): Promise<boolean> {
    try {
      const cache = shared ? this.sharedCache : this.memoryCache;
      cache.clear();
      return true;
    } catch (error) {
      console.error(`[KVStorage] Failed to clear:`, error);
      return false;
    }
  }

  /**
   * Get storage statistics
   */
  getStats() {
    return {
      personal: {
        keys: this.memoryCache.size,
        size: JSON.stringify(Array.from(this.memoryCache.entries())).length
      },
      shared: {
        keys: this.sharedCache.size,
        size: JSON.stringify(Array.from(this.sharedCache.entries())).length
      }
    };
  }
}

// Export singleton instance
export const kvStorage = new KeyValueStorage();

// For backward compatibility with 'storage' name
export const storage = kvStorage;

console.log("[KVStorage] ✅ Key-Value Storage initialized");