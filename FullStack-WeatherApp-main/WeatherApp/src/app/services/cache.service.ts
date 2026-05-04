import { Injectable } from '@angular/core';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiry?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CacheService {
  private readonly DEFAULT_CACHE_EXPIRY = 600000; // 10 minutes
  private memoryCache = new Map<string, any>();

  constructor() {
    this.initializeCache();
  }

  /**
   * Initialize cache from localStorage
   */
  private initializeCache(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          const cached = localStorage.getItem(key);
          if (cached) {
            try {
              this.memoryCache.set(key, JSON.parse(cached));
            } catch (e) {
              localStorage.removeItem(key);
            }
          }
        }
      });
    } catch (e) {
      console.warn('Failed to initialize cache:', e);
    }
  }

  /**
   * Set cache entry
   */
  public set<T>(key: string, data: T, expiry: number = this.DEFAULT_CACHE_EXPIRY): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      expiry
    };

    // Store in memory cache
    this.memoryCache.set(this.getCacheKey(key), entry);

    // Persist to localStorage
    try {
      localStorage.setItem(this.getCacheKey(key), JSON.stringify(entry));
    } catch (e) {
      console.warn(`Failed to set cache for key: ${key}`, e);
    }
  }

  /**
   * Get cache entry
   */
  public get<T>(key: string): T | null {
    const cacheKey = this.getCacheKey(key);
    
    // Try memory cache first
    let entry = this.memoryCache.get(cacheKey);

    // If not in memory, try localStorage
    if (!entry) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          entry = JSON.parse(cached);
          this.memoryCache.set(cacheKey, entry);
        }
      } catch (e) {
        console.warn(`Failed to get cache for key: ${key}`, e);
        return null;
      }
    }

    // Check if cache has expired
    if (entry && this.isCacheValid(entry)) {
      return entry.data as T;
    } else if (entry) {
      // Remove expired cache
      this.remove(key);
    }

    return null;
  }

  /**
   * Check if cache entry exists and is valid
   */
  public has(key: string): boolean {
    const cached = this.get(key);
    return cached !== null;
  }

  /**
   * Remove cache entry
   */
  public remove(key: string): void {
    const cacheKey = this.getCacheKey(key);
    this.memoryCache.delete(cacheKey);
    
    try {
      localStorage.removeItem(cacheKey);
    } catch (e) {
      console.warn(`Failed to remove cache for key: ${key}`, e);
    }
  }

  /**
   * Clear all cache
   */
  public clear(): void {
    // Clear memory cache
    this.memoryCache.clear();

    // Clear localStorage
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {
      console.warn('Failed to clear cache:', e);
    }
  }

  /**
   * Get all cache keys
   */
  public getAllKeys(): string[] {
    const keys: string[] = [];
    this.memoryCache.forEach((_, key) => {
      if (key.startsWith('cache_')) {
        keys.push(key.replace('cache_', ''));
      }
    });
    return keys;
  }

  /**
   * Get cache statistics
   */
  public getStats(): {
    totalEntries: number;
    memorySize: number;
    keys: string[];
  } {
    return {
      totalEntries: this.memoryCache.size,
      memorySize: JSON.stringify(Array.from(this.memoryCache.values())).length,
      keys: this.getAllKeys()
    };
  }

  /**
   * Check if cache entry is still valid
   */
  private isCacheValid(entry: CacheEntry<any>): boolean {
    if (!entry.expiry) {
      return true; // No expiry set, always valid
    }

    const now = Date.now();
    return (now - entry.timestamp) <= entry.expiry;
  }

  /**
   * Get cache key with prefix
   */
  private getCacheKey(key: string): string {
    return `cache_${key}`;
  }

  /**
   * Set cache with specific expiry duration
   */
  public setWithDuration<T>(key: string, data: T, durationMs: number): void {
    this.set(key, data, durationMs);
  }

  /**
   * Get remaining expiry time for a cache entry in milliseconds
   */
  public getRemainingTime(key: string): number {
    const cacheKey = this.getCacheKey(key);
    let entry = this.memoryCache.get(cacheKey);

    if (!entry) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          entry = JSON.parse(cached);
        }
      } catch (e) {
        return 0;
      }
    }

    if (!entry || !entry.expiry) {
      return -1; // No expiry
    }

    const remaining = entry.expiry - (Date.now() - entry.timestamp);
    return remaining > 0 ? remaining : 0;
  }

  /**
   * Increment a numeric cache value
   */
  public increment(key: string, amount: number = 1): number {
    const current = this.get<number>(key) || 0;
    const newValue = current + amount;
    this.set(key, newValue, this.DEFAULT_CACHE_EXPIRY);
    return newValue;
  }

  /**
   * Decrement a numeric cache value
   */
  public decrement(key: string, amount: number = 1): number {
    const current = this.get<number>(key) || 0;
    const newValue = Math.max(0, current - amount);
    this.set(key, newValue, this.DEFAULT_CACHE_EXPIRY);
    return newValue;
  }
}

