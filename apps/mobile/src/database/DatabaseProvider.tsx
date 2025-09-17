import React, { createContext, useContext, useEffect, useState } from 'react';
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { DatabaseService } from '@chessmind/database';

// Import models
import { User } from './models/User';
import { Game } from './models/Game';
import { Move } from './models/Move';
import { Puzzle } from './models/Puzzle';
import { Training } from './models/Training';
import { Analysis } from './models/Analysis';
import { Achievement } from './models/Achievement';
import { Settings } from './models/Settings';

// Import schemas
import { appSchema } from './schema';
import { migrations } from './migrations';

interface DatabaseContextValue {
  database: Database;
  isReady: boolean;
  syncStatus: 'idle' | 'syncing' | 'error' | 'complete';
  lastSyncAt?: Date;
  syncProgress: number;

  // Sync methods
  syncToCloud: () => Promise<void>;
  enableAutoSync: (enabled: boolean) => void;
  forcePullFromCloud: () => Promise<void>;
  forcePushToCloud: () => Promise<void>;

  // Offline management
  getOfflineChanges: () => Promise<any[]>;
  clearOfflineChanges: () => Promise<void>;
  getPendingUploads: () => Promise<any[]>;
}

const DatabaseContext = createContext<DatabaseContextValue | undefined>(undefined);

// Configure the database adapter
const adapter = new SQLiteAdapter({
  schema: appSchema,
  migrations,
  jsi: true, // Use JSI for better performance on newer React Native versions
  onSetUpError: (error) => {
    console.error('Database setup error:', error);
  },
});

// Create the database instance
const database = new Database({
  adapter,
  modelClasses: [
    User,
    Game,
    Move,
    Puzzle,
    Training,
    Analysis,
    Achievement,
    Settings,
  ],
});

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error' | 'complete'>('idle');
  const [lastSyncAt, setLastSyncAt] = useState<Date>();
  const [syncProgress, setSyncProgress] = useState(0);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);

  useEffect(() => {
    initializeDatabase();
  }, []);

  useEffect(() => {
    if (isReady && autoSyncEnabled) {
      // Set up periodic sync every 5 minutes
      const interval = setInterval(() => {
        if (syncStatus === 'idle') {
          syncToCloud().catch(console.error);
        }
      }, 5 * 60 * 1000);

      return () => clearInterval(interval);
    }
  }, [isReady, autoSyncEnabled, syncStatus]);

  const initializeDatabase = async () => {
    try {
      // Initialize WatermelonDB
      await database.adapter.setUpWithSchema(appSchema, migrations);

      // Set up initial data if needed
      await setupInitialData();

      setIsReady(true);
      console.log('Database initialized successfully');

      // Perform initial sync if online
      if (navigator.onLine) {
        await syncToCloud();
      }
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }
  };

  const setupInitialData = async () => {
    await database.write(async () => {
      // Check if settings exist, if not create default settings
      const settingsCollection = database.get<Settings>('settings');
      const existingSettings = await settingsCollection.query().fetch();

      if (existingSettings.length === 0) {
        await settingsCollection.create((settings) => {
          settings.theme = 'auto';
          settings.soundEnabled = true;
          settings.hapticEnabled = true;
          settings.notificationsEnabled = true;
          settings.autoSyncEnabled = true;
          settings.offlineMode = false;
          settings.language = 'en';
          settings.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        });
      }
    });
  };

  const syncToCloud = async () => {
    if (syncStatus === 'syncing') return;

    try {
      setSyncStatus('syncing');
      setSyncProgress(0);

      // Get all collections that need syncing
      const collections = [
        { name: 'games', collection: database.get<Game>('games') },
        { name: 'moves', collection: database.get<Move>('moves') },
        { name: 'puzzles', collection: database.get<Puzzle>('puzzles') },
        { name: 'trainings', collection: database.get<Training>('trainings') },
        { name: 'analyses', collection: database.get<Analysis>('analyses') },
        { name: 'achievements', collection: database.get<Achievement>('achievements') },
      ];

      let completedCollections = 0;
      const totalCollections = collections.length;

      for (const { name, collection } of collections) {
        try {
          // Get records that need syncing (marked as dirty or created offline)
          const pendingRecords = await collection
            .query()
            .where('_status', 'created')
            .or('_status', 'updated')
            .fetch();

          if (pendingRecords.length > 0) {
            // Push local changes to cloud
            await DatabaseService.syncCollection(name, pendingRecords);

            // Mark records as synced
            await database.write(async () => {
              for (const record of pendingRecords) {
                await record.update((r) => {
                  r._raw._status = 'synced';
                });
              }
            });
          }

          // Pull updates from cloud
          const cloudUpdates = await DatabaseService.getCollectionUpdates(name, lastSyncAt);

          if (cloudUpdates.length > 0) {
            await database.write(async () => {
              for (const update of cloudUpdates) {
                try {
                  const existingRecord = await collection.find(update.id);
                  await existingRecord.update((r) => {
                    Object.assign(r, update.data);
                    r._raw._status = 'synced';
                  });
                } catch (error) {
                  // Record doesn't exist locally, create it
                  await collection.create((r) => {
                    Object.assign(r, update.data);
                    r._raw.id = update.id;
                    r._raw._status = 'synced';
                  });
                }
              }
            });
          }

          completedCollections++;
          setSyncProgress((completedCollections / totalCollections) * 100);

        } catch (error) {
          console.error(`Failed to sync collection ${name}:`, error);
        }
      }

      setLastSyncAt(new Date());
      setSyncStatus('complete');

      // Reset to idle after a short delay
      setTimeout(() => setSyncStatus('idle'), 1000);

    } catch (error) {
      console.error('Sync failed:', error);
      setSyncStatus('error');

      // Reset to idle after showing error
      setTimeout(() => setSyncStatus('idle'), 3000);
    } finally {
      setSyncProgress(0);
    }
  };

  const enableAutoSync = async (enabled: boolean) => {
    setAutoSyncEnabled(enabled);

    // Update settings in database
    await database.write(async () => {
      const settingsCollection = database.get<Settings>('settings');
      const settings = await settingsCollection.query().fetch();

      if (settings.length > 0) {
        await settings[0].update((s) => {
          s.autoSyncEnabled = enabled;
        });
      }
    });
  };

  const forcePullFromCloud = async () => {
    try {
      setSyncStatus('syncing');

      // Pull all data from cloud, overriding local changes
      const collections = ['games', 'moves', 'puzzles', 'trainings', 'analyses', 'achievements'];

      for (const collectionName of collections) {
        const cloudData = await DatabaseService.getAllCollectionData(collectionName);
        const collection = database.get(collectionName);

        await database.write(async () => {
          // Clear existing data
          const existingRecords = await collection.query().fetch();
          for (const record of existingRecords) {
            await record.markAsDeleted();
          }

          // Insert cloud data
          for (const item of cloudData) {
            await collection.create((r) => {
              Object.assign(r, item);
              r._raw._status = 'synced';
            });
          }
        });
      }

      setLastSyncAt(new Date());
      setSyncStatus('complete');
      setTimeout(() => setSyncStatus('idle'), 1000);

    } catch (error) {
      console.error('Force pull failed:', error);
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 3000);
    }
  };

  const forcePushToCloud = async () => {
    try {
      setSyncStatus('syncing');

      // Push all local data to cloud, overriding cloud data
      const collections = [
        { name: 'games', collection: database.get<Game>('games') },
        { name: 'moves', collection: database.get<Move>('moves') },
        { name: 'puzzles', collection: database.get<Puzzle>('puzzles') },
        { name: 'trainings', collection: database.get<Training>('trainings') },
        { name: 'analyses', collection: database.get<Analysis>('analyses') },
        { name: 'achievements', collection: database.get<Achievement>('achievements') },
      ];

      for (const { name, collection } of collections) {
        const allRecords = await collection.query().fetch();
        await DatabaseService.replaceCollectionData(name, allRecords);

        // Mark all as synced
        await database.write(async () => {
          for (const record of allRecords) {
            await record.update((r) => {
              r._raw._status = 'synced';
            });
          }
        });
      }

      setLastSyncAt(new Date());
      setSyncStatus('complete');
      setTimeout(() => setSyncStatus('idle'), 1000);

    } catch (error) {
      console.error('Force push failed:', error);
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 3000);
    }
  };

  const getOfflineChanges = async () => {
    const changes = [];
    const collections = [
      { name: 'games', collection: database.get<Game>('games') },
      { name: 'moves', collection: database.get<Move>('moves') },
      { name: 'puzzles', collection: database.get<Puzzle>('puzzles') },
      { name: 'trainings', collection: database.get<Training>('trainings') },
      { name: 'analyses', collection: database.get<Analysis>('analyses') },
      { name: 'achievements', collection: database.get<Achievement>('achievements') },
    ];

    for (const { name, collection } of collections) {
      const pendingRecords = await collection
        .query()
        .where('_status', 'created')
        .or('_status', 'updated')
        .fetch();

      for (const record of pendingRecords) {
        changes.push({
          collection: name,
          id: record.id,
          status: record._raw._status,
          data: record._raw,
        });
      }
    }

    return changes;
  };

  const clearOfflineChanges = async () => {
    const collections = [
      database.get<Game>('games'),
      database.get<Move>('moves'),
      database.get<Puzzle>('puzzles'),
      database.get<Training>('trainings'),
      database.get<Analysis>('analyses'),
      database.get<Achievement>('achievements'),
    ];

    await database.write(async () => {
      for (const collection of collections) {
        const pendingRecords = await collection
          .query()
          .where('_status', 'created')
          .or('_status', 'updated')
          .fetch();

        for (const record of pendingRecords) {
          await record.update((r) => {
            r._raw._status = 'synced';
          });
        }
      }
    });
  };

  const getPendingUploads = async () => {
    // This would return files/images that need to be uploaded
    // For now, return empty array
    return [];
  };

  const value: DatabaseContextValue = {
    database,
    isReady,
    syncStatus,
    lastSyncAt,
    syncProgress,
    syncToCloud,
    enableAutoSync,
    forcePullFromCloud,
    forcePushToCloud,
    getOfflineChanges,
    clearOfflineChanges,
    getPendingUploads,
  };

  return (
    <DatabaseContext.Provider value={value}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): DatabaseContextValue {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
}