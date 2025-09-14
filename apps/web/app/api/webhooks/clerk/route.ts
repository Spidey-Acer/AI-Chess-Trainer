import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { WebhookEvent } from '@clerk/nextjs/server';
import { createSystemDatabaseClient } from '@chessmind/database';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    throw new Error('Please add CLERK_WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local');
  }

  // Get the headers
  const headerPayload = headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  // If there are no headers, error out
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error occured -- no svix headers', {
      status: 400,
    });
  }

  // Get the body
  const payload = await req.text();
  const body = JSON.parse(payload);

  // Create a new Svix instance with your secret.
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: WebhookEvent;

  // Verify the payload with the headers
  try {
    evt = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return new Response('Error occured', {
      status: 400,
    });
  }

  const { id } = evt.data;
  const eventType = evt.type;

  console.log(`Webhook with an ID of ${id} and type of ${eventType}`);
  console.log('Webhook body:', body);

  const db = createSystemDatabaseClient();

  try {
    switch (eventType) {
      case 'user.created':
        await handleUserCreated(evt, db);
        break;
      case 'user.updated':
        await handleUserUpdated(evt, db);
        break;
      case 'user.deleted':
        await handleUserDeleted(evt, db);
        break;
      case 'organization.created':
        await handleOrganizationCreated(evt, db);
        break;
      case 'organization.updated':
        await handleOrganizationUpdated(evt, db);
        break;
      case 'organization.deleted':
        await handleOrganizationDeleted(evt, db);
        break;
      case 'organizationMembership.created':
        await handleMembershipCreated(evt, db);
        break;
      case 'organizationMembership.updated':
        await handleMembershipUpdated(evt, db);
        break;
      case 'organizationMembership.deleted':
        await handleMembershipDeleted(evt, db);
        break;
      default:
        console.log(`Unhandled event type: ${eventType}`);
    }
  } catch (error) {
    console.error('Error handling webhook:', error);
    return new Response('Error processing webhook', { status: 500 });
  }

  return new Response('', { status: 200 });
}

async function handleUserCreated(evt: WebhookEvent, db: any) {
  const { id, email_addresses, first_name, last_name, username, image_url } = evt.data;

  const primaryEmail = email_addresses?.find(email => email.id === evt.data.primary_email_address_id);

  await db.user.create({
    data: {
      clerkId: id,
      email: primaryEmail?.email_address || '',
      firstName: first_name || '',
      lastName: last_name || '',
      username: username || `user_${id.slice(0, 8)}`,
      avatarUrl: image_url || null,
      isActive: true,
      preferences: {
        create: {
          theme: 'light',
          boardTheme: 'wood',
          pieceSet: 'standard',
          coachingLevel: 'INTERMEDIATE',
          voiceEnabled: false,
          autoAnalysis: true,
          emailNotifications: true,
          pushNotifications: true,
          trainingReminders: true,
          achievementAlerts: true,
        }
      },
      statistics: {
        create: {
          totalGames: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          winRate: 0,
          averageAccuracy: 0,
          puzzlesSolved: 0,
          studyTimeHours: 0,
          currentStreak: 0,
          bestStreak: 0,
          ratingProgress: [],
        }
      }
    }
  });

  console.log('User created in database:', id);
}

async function handleUserUpdated(evt: WebhookEvent, db: any) {
  const { id, email_addresses, first_name, last_name, username, image_url } = evt.data;

  const primaryEmail = email_addresses?.find(email => email.id === evt.data.primary_email_address_id);

  await db.user.update({
    where: { clerkId: id },
    data: {
      email: primaryEmail?.email_address || '',
      firstName: first_name || '',
      lastName: last_name || '',
      username: username || `user_${id.slice(0, 8)}`,
      avatarUrl: image_url || null,
    }
  });

  console.log('User updated in database:', id);
}

async function handleUserDeleted(evt: WebhookEvent, db: any) {
  const { id } = evt.data;

  await db.user.update({
    where: { clerkId: id },
    data: {
      isActive: false,
      deletedAt: new Date(),
    }
  });

  console.log('User marked as deleted in database:', id);
}

async function handleOrganizationCreated(evt: WebhookEvent, db: any) {
  const { id, name, slug, created_by } = evt.data;

  await db.organization.create({
    data: {
      clerkId: id,
      name: name || '',
      slug: slug || `org-${id.slice(0, 8)}`,
      type: 'SCHOOL',
      subscriptionTier: 'FREE',
      maxMembers: 50,
      owner: {
        connect: {
          clerkId: created_by
        }
      },
      settings: {
        allowPublicJoin: false,
        requireApproval: true,
        enableTournaments: true,
        enableAnalysis: true
      }
    }
  });

  console.log('Organization created in database:', id);
}

async function handleOrganizationUpdated(evt: WebhookEvent, db: any) {
  const { id, name, slug } = evt.data;

  await db.organization.update({
    where: { clerkId: id },
    data: {
      name: name || '',
      slug: slug || `org-${id.slice(0, 8)}`,
    }
  });

  console.log('Organization updated in database:', id);
}

async function handleOrganizationDeleted(evt: WebhookEvent, db: any) {
  const { id } = evt.data;

  await db.organization.update({
    where: { clerkId: id },
    data: {
      isActive: false,
    }
  });

  console.log('Organization marked as deleted in database:', id);
}

async function handleMembershipCreated(evt: WebhookEvent, db: any) {
  const { organization, public_user_data, role } = evt.data;

  const user = await db.user.findUnique({
    where: { clerkId: public_user_data.user_id }
  });

  const org = await db.organization.findUnique({
    where: { clerkId: organization.id }
  });

  if (user && org) {
    await db.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: org.id,
        role: role.toUpperCase(),
      }
    });
  }

  console.log('Organization membership created in database');
}

async function handleMembershipUpdated(evt: WebhookEvent, db: any) {
  const { organization, public_user_data, role } = evt.data;

  const user = await db.user.findUnique({
    where: { clerkId: public_user_data.user_id }
  });

  const org = await db.organization.findUnique({
    where: { clerkId: organization.id }
  });

  if (user && org) {
    await db.organizationMember.update({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: org.id
        }
      },
      data: {
        role: role.toUpperCase(),
      }
    });
  }

  console.log('Organization membership updated in database');
}

async function handleMembershipDeleted(evt: WebhookEvent, db: any) {
  const { organization, public_user_data } = evt.data;

  const user = await db.user.findUnique({
    where: { clerkId: public_user_data.user_id }
  });

  const org = await db.organization.findUnique({
    where: { clerkId: organization.id }
  });

  if (user && org) {
    await db.organizationMember.delete({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: org.id
        }
      }
    });
  }

  console.log('Organization membership deleted from database');
}