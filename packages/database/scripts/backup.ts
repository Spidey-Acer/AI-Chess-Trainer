#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';

const BACKUP_DIR = path.join(process.cwd(), 'backups');
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

// Ensure backup directory exists
if (!existsSync(BACKUP_DIR)) {
  mkdirSync(BACKUP_DIR, { recursive: true });
}

function parsePostgresUrl(url: string) {
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid PostgreSQL URL format');
  }

  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: match[4],
    database: match[5]
  };
}

async function createBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(BACKUP_DIR, `backup-${timestamp}.sql`);

  console.log('📦 Creating database backup...');

  try {
    const dbConfig = parsePostgresUrl(DATABASE_URL);

    // Use pg_dump to create backup
    const command = `pg_dump -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.user} -d ${dbConfig.database} --no-password > "${backupFile}"`;

    // Set password environment variable
    process.env.PGPASSWORD = dbConfig.password;

    execSync(command, { stdio: 'inherit' });

    console.log(`✅ Backup created successfully: ${backupFile}`);
    return backupFile;
  } catch (error) {
    console.error('❌ Backup failed:', error);
    throw error;
  }
}

async function restoreBackup(backupFile: string) {
  console.log(`🔄 Restoring database from: ${backupFile}`);

  try {
    const dbConfig = parsePostgresUrl(DATABASE_URL);

    // Drop and recreate database (dangerous!)
    console.log('⚠️ WARNING: This will destroy the current database!');

    const command = `psql -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.user} -d ${dbConfig.database} --no-password < "${backupFile}"`;

    // Set password environment variable
    process.env.PGPASSWORD = dbConfig.password;

    execSync(command, { stdio: 'inherit' });

    console.log('✅ Database restored successfully');
  } catch (error) {
    console.error('❌ Restore failed:', error);
    throw error;
  }
}

async function listBackups() {
  console.log('📋 Available backups:');

  try {
    const files = execSync(`ls -la "${BACKUP_DIR}"/*.sql`, { encoding: 'utf8' });
    console.log(files);
  } catch (error) {
    console.log('No backup files found');
  }
}

// CLI interface
const command = process.argv[2];
const backupFile = process.argv[3];

switch (command) {
  case 'create':
    createBackup();
    break;
  case 'restore':
    if (!backupFile) {
      console.error('❌ Please provide backup file path');
      process.exit(1);
    }
    restoreBackup(backupFile);
    break;
  case 'list':
    listBackups();
    break;
  default:
    console.log(`
Usage: pnpm db:backup <command>

Commands:
  create                Create a new backup
  restore <file>        Restore from backup file
  list                  List available backups

Examples:
  pnpm db:backup create
  pnpm db:backup restore ./backups/backup-2024-01-15T10-30-00.sql
  pnpm db:backup list
`);
}

export { createBackup, restoreBackup, listBackups };