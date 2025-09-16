import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Database } from '@nozbe/watermelondb';
import { synchronize } from '@nozbe/watermelondb/sync';
import { Q } from '@nozbe/watermelondb';
import { nativeFeatures } from './NativeFeatures';

interface SyncOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  entity: string;
  data: any;
  timestamp: number;
  retryCount: number;
}

interface CacheEntry {
  key: string;
  data: any;
  timestamp: number;
  ttl: number;
}

export class OfflineManager {
  private static instance: OfflineManager;
  private database: Database | null = null;
  private syncQueue: SyncOperation[] = [];
  private isSyncing: boolean = false;
  private syncInterval: NodeJS.Timeout | null = null;
  private networkUnsubscribe: (() => void) | null = null;
  private lastSyncTime: Date | null = null;

  // Cache configuration
  private readonly CACHE_PREFIX = '@chessmind_cache:';
  private readonly DEFAULT_TTL = 3600000; // 1 hour
  private readonly MAX_CACHE_SIZE = 50 * 1024 * 1024; // 50MB
  private currentCacheSize: number = 0;

  static getInstance(): OfflineManager {
    if (!OfflineManager.instance) {
      OfflineManager.instance = new OfflineManager();
    }
    return OfflineManager.instance;
  }

  async initialize(): Promise<void> {
    try {
      // Load sync queue from storage
      await this.loadSyncQueue();

      // Calculate current cache size
      await this.calculateCacheSize();

      // Set up network listener
      this.setupNetworkListener();

      // Start periodic sync
      this.startPeriodicSync();

      // Load last sync time
      const lastSync = await AsyncStorage.getItem('@chessmind:last_sync');
      if (lastSync) {
        this.lastSyncTime = new Date(lastSync);
      }

      console.log('Offline manager initialized');
    } catch (error) {
      console.error('Offline manager initialization error:', error);
    }
  }

  setDatabase(database: Database): void {
    this.database = database;
  }

  // ============================================================================
  // SYNC OPERATIONS
  // ============================================================================

  async syncWithServer(): Promise<void> {
    if (this.isSyncing) {
      console.log('Sync already in progress');
      return;
    }

    const isConnected = await nativeFeatures.isConnected();
    if (!isConnected) {
      console.log('No internet connection - skipping sync');
      return;
    }

    this.isSyncing = true;

    try {
      console.log('Starting sync with server...');

      if (!this.database) {
        throw new Error('Database not initialized');
      }

      // Perform WatermelonDB sync
      await synchronize({
        database: this.database,
        pullChanges: async ({ lastPulledAt, schemaVersion, migration }) => {
          // Fetch changes from server
          const response = await this.fetchChangesFromServer(lastPulledAt);

          return {
            changes: response.changes,
            timestamp: response.timestamp,
          };
        },
        pushChanges: async ({ changes, lastPulledAt }) => {
          // Push local changes to server
          await this.pushChangesToServer(changes);
        },
        migrationsEnabledAtVersion: 1,
      });

      // Process sync queue
      await this.processSyncQueue();

      // Update last sync time
      this.lastSyncTime = new Date();
      await AsyncStorage.setItem('@chessmind:last_sync', this.lastSyncTime.toISOString());

      console.log('Sync completed successfully');

      // Send notification
      await nativeFeatures.sendLocalNotification(
        'Sync Complete',
        'Your chess data has been synchronized.',
        { type: 'sync_complete' }
      );
    } catch (error) {
      console.error('Sync error:', error);

      // Retry failed operations
      await this.handleSyncError(error);
    } finally {
      this.isSyncing = false;
    }
  }

  private async fetchChangesFromServer(lastPulledAt: number | null): Promise<any> {
    try {
      // Implement API call to fetch changes
      const response = await fetch('/api/sync/pull', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify({
          lastPulledAt,
          schemaVersion: 1,
        }),
      });

      if (!response.ok) {
        throw new Error(`Sync pull failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Fetch changes error:', error);
      throw error;
    }
  }

  private async pushChangesToServer(changes: any): Promise<void> {
    try {
      const response = await fetch('/api/sync/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify({ changes }),
      });

      if (!response.ok) {
        throw new Error(`Sync push failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Push changes error:', error);
      throw error;
    }
  }

  // ============================================================================
  // SYNC QUEUE MANAGEMENT
  // ============================================================================

  async addToSyncQueue(operation: Omit<SyncOperation, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const syncOp: SyncOperation = {
      ...operation,
      id: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retryCount: 0,
    };

    this.syncQueue.push(syncOp);
    await this.saveSyncQueue();

    // Try to sync immediately if connected
    const isConnected = await nativeFeatures.isConnected();
    if (isConnected && !this.isSyncing) {
      this.processSyncQueue();
    }
  }

  private async processSyncQueue(): Promise<void> {
    const failedOperations: SyncOperation[] = [];

    for (const operation of this.syncQueue) {
      try {
        await this.executeSyncOperation(operation);
      } catch (error) {
        console.error(`Sync operation failed: ${operation.id}`, error);

        operation.retryCount++;

        if (operation.retryCount < 3) {
          failedOperations.push(operation);
        } else {
          console.error(`Sync operation abandoned after 3 retries: ${operation.id}`);
        }
      }
    }

    this.syncQueue = failedOperations;
    await this.saveSyncQueue();
  }

  private async executeSyncOperation(operation: SyncOperation): Promise<void> {
    const endpoint = `/api/${operation.entity}`;
    const method = operation.type === 'create' ? 'POST' :
                   operation.type === 'update' ? 'PUT' :
                   'DELETE';

    const response = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await this.getAuthToken()}`,
      },
      body: method !== 'DELETE' ? JSON.stringify(operation.data) : undefined,
    });

    if (!response.ok) {
      throw new Error(`Sync operation failed: ${response.status}`);
    }
  }

  private async loadSyncQueue(): Promise<void> {
    try {
      const queueData = await AsyncStorage.getItem('@chessmind:sync_queue');
      if (queueData) {
        this.syncQueue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Load sync queue error:', error);
      this.syncQueue = [];
    }
  }

  private async saveSyncQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem('@chessmind:sync_queue', JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('Save sync queue error:', error);
    }
  }

  // ============================================================================
  // CACHING
  // ============================================================================

  async cacheData(key: string, data: any, ttl: number = this.DEFAULT_TTL): Promise<void> {
    try {
      const cacheKey = `${this.CACHE_PREFIX}${key}`;
      const cacheEntry: CacheEntry = {
        key,
        data,
        timestamp: Date.now(),
        ttl,
      };

      const dataSize = JSON.stringify(cacheEntry).length;

      // Check cache size limit
      if (this.currentCacheSize + dataSize > this.MAX_CACHE_SIZE) {
        await this.evictOldCache();
      }

      await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheEntry));
      this.currentCacheSize += dataSize;
    } catch (error) {
      console.error('Cache data error:', error);
    }
  }

  async getCachedData<T>(key: string): Promise<T | null> {
    try {
      const cacheKey = `${this.CACHE_PREFIX}${key}`;
      const cacheData = await AsyncStorage.getItem(cacheKey);

      if (!cacheData) {
        return null;
      }

      const cacheEntry: CacheEntry = JSON.parse(cacheData);

      // Check if cache is expired
      if (Date.now() - cacheEntry.timestamp > cacheEntry.ttl) {
        await AsyncStorage.removeItem(cacheKey);
        return null;
      }

      return cacheEntry.data as T;
    } catch (error) {
      console.error('Get cached data error:', error);
      return null;
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
      this.currentCacheSize = 0;
    } catch (error) {
      console.error('Clear cache error:', error);
    }
  }

  private async evictOldCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));

      const cacheEntries: CacheEntry[] = [];

      for (const key of cacheKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          cacheEntries.push(JSON.parse(data));
        }
      }

      // Sort by timestamp (oldest first)
      cacheEntries.sort((a, b) => a.timestamp - b.timestamp);

      // Remove oldest 25% of cache
      const toRemove = Math.ceil(cacheEntries.length * 0.25);
      const keysToRemove = cacheEntries.slice(0, toRemove).map(e => `${this.CACHE_PREFIX}${e.key}`);

      await AsyncStorage.multiRemove(keysToRemove);

      // Recalculate cache size
      await this.calculateCacheSize();
    } catch (error) {
      console.error('Cache eviction error:', error);
    }
  }

  private async calculateCacheSize(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));

      let totalSize = 0;

      for (const key of cacheKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          totalSize += data.length;
        }
      }

      this.currentCacheSize = totalSize;
    } catch (error) {
      console.error('Calculate cache size error:', error);
      this.currentCacheSize = 0;
    }
  }

  // ============================================================================
  // NETWORK HANDLING
  // ============================================================================

  private setupNetworkListener(): void {
    this.networkUnsubscribe = NetInfo.addEventListener(state => {
      if (state.isInternetReachable && !this.isSyncing) {
        // Network became available - trigger sync
        console.log('Network available - triggering sync');
        this.syncWithServer();
      }
    });
  }

  private startPeriodicSync(): void {
    // Sync every 15 minutes when connected
    this.syncInterval = setInterval(async () => {
      const isConnected = await nativeFeatures.isConnected();
      if (isConnected) {
        await this.syncWithServer();
      }
    }, 15 * 60 * 1000); // 15 minutes
  }

  private async handleSyncError(error: any): Promise<void> {
    // Log error for debugging
    console.error('Sync error details:', error);

    // Schedule retry with exponential backoff
    const retryDelay = Math.min(60000, 1000 * Math.pow(2, this.syncQueue.length));

    setTimeout(() => {
      this.syncWithServer();
    }, retryDelay);
  }

  private async getAuthToken(): Promise<string> {
    // Get auth token from secure storage
    const token = await nativeFeatures.getSecureData('auth_token');
    return token || '';
  }

  // ============================================================================
  // CLEANUP
  // ============================================================================

  async cleanup(): Promise<void> {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    if (this.networkUnsubscribe) {
      this.networkUnsubscribe();
      this.networkUnsubscribe = null;
    }

    // Perform final sync if possible
    const isConnected = await nativeFeatures.isConnected();
    if (isConnected && this.syncQueue.length > 0) {
      await this.processSyncQueue();
    }
  }

  // ============================================================================
  // STATUS & METRICS
  // ============================================================================

  getOfflineStatus(): {
    syncQueueSize: number;
    lastSyncTime: Date | null;
    cacheSize: number;
    isSyncing: boolean;
  } {
    return {
      syncQueueSize: this.syncQueue.length,
      lastSyncTime: this.lastSyncTime,
      cacheSize: this.currentCacheSize,
      isSyncing: this.isSyncing,
    };
  }
}

// Export singleton instance
export const offlineManager = OfflineManager.getInstance();