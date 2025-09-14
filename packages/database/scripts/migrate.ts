#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

const prisma = new PrismaClient();

async function runMigrations() {
  console.log('🔄 Starting database migration...');

  try {
    // Generate Prisma client
    console.log('📦 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Run database migrations
    console.log('🗄️ Running database migrations...');
    execSync('npx prisma db push', { stdio: 'inherit' });

    console.log('✅ Database migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function resetDatabase() {
  console.log('🔄 Resetting database...');

  try {
    // Reset database
    console.log('🗑️ Resetting database...');
    execSync('npx prisma db push --force-reset', { stdio: 'inherit' });

    // Generate client
    console.log('📦 Regenerating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    console.log('✅ Database reset completed successfully!');
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function checkDatabaseConnection() {
  console.log('🔍 Checking database connection...');

  try {
    await prisma.$connect();
    console.log('✅ Database connection successful!');

    // Check if database is properly set up
    const userCount = await prisma.user.count();
    console.log(`📊 Current user count: ${userCount}`);

  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
}

// CLI interface
const command = process.argv[2];

switch (command) {
  case 'migrate':
    runMigrations();
    break;
  case 'reset':
    resetDatabase();
    break;
  case 'check':
    checkDatabaseConnection()
      .then(() => prisma.$disconnect())
      .catch(() => process.exit(1));
    break;
  default:
    console.log(`
Usage: pnpm db <command>

Commands:
  migrate    Run database migrations
  reset      Reset database (destructive)
  check      Check database connection
  seed       Run seed data
`);
}