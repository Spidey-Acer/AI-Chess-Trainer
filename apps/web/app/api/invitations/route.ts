import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import { createDatabaseClient } from '@chessmind/database';
import { createPermissionChecker, PERMISSIONS } from '@chessmind/auth';
import { z } from 'zod';
import { nanoid } from 'nanoid';

const createInvitationSchema = z.object({
  email: z.string().email(),
  organizationId: z.string(),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN']),
  message: z.string().optional(),
});

const acceptInvitationSchema = z.object({
  token: z.string(),
});

// Create invitation
export async function POST(request: NextRequest) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { email, organizationId, role, message } = createInvitationSchema.parse(body);

    const db = createDatabaseClient({ userId });

    // Check if user has permission to invite to this organization
    const organization = await db.organization.findUnique({
      where: { id: organizationId },
      include: { members: true }
    });

    if (!organization) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Check permissions
    const userMembership = organization.members.find(m => m.userId === userId);
    if (!userMembership || !['ADMIN'].includes(userMembership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Check if user is already a member
    const existingUser = await db.user.findUnique({
      where: { email },
      include: { organizations: true }
    });

    if (existingUser && existingUser.organizations.some(m => m.organizationId === organizationId)) {
      return NextResponse.json({ error: 'User already a member' }, { status: 400 });
    }

    // Check if invitation already exists
    const existingInvitation = await db.organizationInvitation.findUnique({
      where: {
        email_organizationId: {
          email,
          organizationId
        }
      }
    });

    if (existingInvitation && existingInvitation.expiresAt > new Date()) {
      return NextResponse.json({ error: 'Invitation already sent' }, { status: 400 });
    }

    // Create invitation
    const token = nanoid(32);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    const invitation = await db.organizationInvitation.upsert({
      where: {
        email_organizationId: {
          email,
          organizationId
        }
      },
      update: {
        role,
        token,
        expiresAt,
      },
      create: {
        email,
        organizationId,
        role,
        token,
        expiresAt,
      },
      include: {
        organization: true
      }
    });

    // Send invitation email (integrate with your email service)
    await sendInvitationEmail({
      email,
      organizationName: organization.name,
      inviterName: `${userId}`, // You'd get this from user data
      role,
      token,
      message,
    });

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
      }
    });

  } catch (error) {
    console.error('Error creating invitation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Accept invitation
export async function PUT(request: NextRequest) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { token } = acceptInvitationSchema.parse(body);

    const db = createDatabaseClient({ userId });

    // Find invitation
    const invitation = await db.organizationInvitation.findUnique({
      where: { token },
      include: { organization: true }
    });

    if (!invitation) {
      return NextResponse.json({ error: 'Invalid invitation' }, { status: 400 });
    }

    if (invitation.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invitation expired' }, { status: 400 });
    }

    // Get current user
    const user = await db.user.findUnique({
      where: { clerkId: userId }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if invitation email matches user email
    if (user.email !== invitation.email) {
      return NextResponse.json({ error: 'Email mismatch' }, { status: 400 });
    }

    // Check if already a member
    const existingMembership = await db.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: invitation.organizationId
        }
      }
    });

    if (existingMembership) {
      return NextResponse.json({ error: 'Already a member' }, { status: 400 });
    }

    // Create membership
    const membership = await db.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: invitation.organizationId,
        role: invitation.role,
      },
      include: {
        organization: true,
        user: true
      }
    });

    // Delete invitation
    await db.organizationInvitation.delete({
      where: { id: invitation.id }
    });

    // Send welcome email
    await sendWelcomeEmail({
      email: user.email,
      organizationName: invitation.organization.name,
      role: invitation.role,
    });

    return NextResponse.json({
      success: true,
      membership: {
        id: membership.id,
        role: membership.role,
        organization: {
          id: membership.organization.id,
          name: membership.organization.name,
          slug: membership.organization.slug,
        }
      }
    });

  } catch (error) {
    console.error('Error accepting invitation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get pending invitations for organization
export async function GET(request: NextRequest) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json({ error: 'Organization ID required' }, { status: 400 });
    }

    const db = createDatabaseClient({ userId, organizationId });

    // Check permissions
    const organization = await db.organization.findUnique({
      where: { id: organizationId },
      include: { members: true }
    });

    if (!organization) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const userMembership = organization.members.find(m => m.userId === userId);
    if (!userMembership || !['ADMIN'].includes(userMembership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Get pending invitations
    const invitations = await db.organizationInvitation.findMany({
      where: {
        organizationId,
        expiresAt: {
          gt: new Date()
        }
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({ invitations });

  } catch (error) {
    console.error('Error fetching invitations:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Cancel invitation
export async function DELETE(request: NextRequest) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const invitationId = searchParams.get('id');

    if (!invitationId) {
      return NextResponse.json({ error: 'Invitation ID required' }, { status: 400 });
    }

    const db = createDatabaseClient({ userId });

    // Find invitation
    const invitation = await db.organizationInvitation.findUnique({
      where: { id: invitationId },
      include: {
        organization: {
          include: { members: true }
        }
      }
    });

    if (!invitation) {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    // Check permissions
    const userMembership = invitation.organization.members.find(m => m.userId === userId);
    if (!userMembership || !['ADMIN'].includes(userMembership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Delete invitation
    await db.organizationInvitation.delete({
      where: { id: invitationId }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Error canceling invitation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Email service functions (implement with your preferred email service)
async function sendInvitationEmail({
  email,
  organizationName,
  inviterName,
  role,
  token,
  message,
}: {
  email: string;
  organizationName: string;
  inviterName: string;
  role: string;
  token: string;
  message?: string;
}) {
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invitations/accept?token=${token}`;

  // Implementation would use Resend, SendGrid, etc.
  console.log(`Sending invitation email to ${email} for ${organizationName} as ${role}`);
  console.log(`Invite URL: ${inviteUrl}`);

  // TODO: Implement actual email sending
  // await emailService.send({
  //   to: email,
  //   subject: `You're invited to join ${organizationName}`,
  //   html: generateInvitationEmailHTML({
  //     organizationName,
  //     inviterName,
  //     role,
  //     inviteUrl,
  //     message,
  //   })
  // });
}

async function sendWelcomeEmail({
  email,
  organizationName,
  role,
}: {
  email: string;
  organizationName: string;
  role: string;
}) {
  console.log(`Sending welcome email to ${email} for ${organizationName}`);

  // TODO: Implement actual welcome email
}