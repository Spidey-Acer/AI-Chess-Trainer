// Role-Based Access Control (RBAC) system
import { User } from '@clerk/nextjs/server';

// Define permission types
export type Permission =
  // User permissions
  | 'user:read' | 'user:update' | 'user:delete'
  // Game permissions
  | 'game:create' | 'game:read' | 'game:update' | 'game:delete'
  | 'game:analyze' | 'game:share'
  // Puzzle permissions
  | 'puzzle:create' | 'puzzle:read' | 'puzzle:update' | 'puzzle:delete'
  | 'puzzle:attempt' | 'puzzle:moderate'
  // Organization permissions
  | 'org:read' | 'org:update' | 'org:delete' | 'org:manage_members'
  | 'org:manage_billing' | 'org:view_analytics'
  // Class permissions
  | 'class:create' | 'class:read' | 'class:update' | 'class:delete'
  | 'class:manage_students' | 'class:assign_homework'
  // Assignment permissions
  | 'assignment:create' | 'assignment:read' | 'assignment:update' | 'assignment:delete'
  | 'assignment:submit' | 'assignment:grade'
  // Tournament permissions
  | 'tournament:create' | 'tournament:read' | 'tournament:update' | 'tournament:delete'
  | 'tournament:participate' | 'tournament:moderate'
  // System permissions
  | 'system:admin' | 'system:moderate' | 'system:support';

// Define roles
export type Role = 'student' | 'teacher' | 'admin' | 'super_admin';

// Permission matrix
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  student: [
    'user:read', 'user:update',
    'game:create', 'game:read', 'game:update', 'game:delete', 'game:analyze', 'game:share',
    'puzzle:read', 'puzzle:attempt',
    'org:read',
    'class:read',
    'assignment:read', 'assignment:submit',
    'tournament:read', 'tournament:participate'
  ],

  teacher: [
    // All student permissions
    ...ROLE_PERMISSIONS.student,
    // Additional teacher permissions
    'puzzle:create', 'puzzle:update', 'puzzle:delete', 'puzzle:moderate',
    'org:update', 'org:view_analytics',
    'class:create', 'class:update', 'class:delete', 'class:manage_students', 'class:assign_homework',
    'assignment:create', 'assignment:update', 'assignment:delete', 'assignment:grade',
    'tournament:create', 'tournament:update', 'tournament:delete', 'tournament:moderate'
  ],

  admin: [
    // All teacher permissions
    ...ROLE_PERMISSIONS.teacher,
    // Additional admin permissions
    'user:delete',
    'org:delete', 'org:manage_members', 'org:manage_billing',
    'system:moderate', 'system:support'
  ],

  super_admin: [
    // All admin permissions
    ...ROLE_PERMISSIONS.admin,
    // Additional super admin permissions
    'system:admin'
  ]
};

// Context-specific permissions
export interface AccessContext {
  userId?: string;
  organizationId?: string;
  resourceOwnerId?: string;
  resourceType?: string;
  resourceId?: string;
}

// Permission checker
export class PermissionChecker {
  private role: Role;
  private userId: string;
  private organizationId?: string;

  constructor(role: Role, userId: string, organizationId?: string) {
    this.role = role;
    this.userId = userId;
    this.organizationId = organizationId;
  }

  hasPermission(permission: Permission, context?: AccessContext): boolean {
    // Check if role has the permission
    if (!ROLE_PERMISSIONS[this.role].includes(permission)) {
      return false;
    }

    // Apply context-specific rules
    if (context) {
      return this.checkContextualPermission(permission, context);
    }

    return true;
  }

  private checkContextualPermission(permission: Permission, context: AccessContext): boolean {
    // User can only modify their own resources (unless admin+)
    if (permission.includes(':update') || permission.includes(':delete')) {
      if (context.resourceOwnerId && context.resourceOwnerId !== this.userId) {
        return ['admin', 'super_admin'].includes(this.role);
      }
    }

    // Organization-scoped permissions
    if (permission.startsWith('org:') && context.organizationId) {
      if (context.organizationId !== this.organizationId && this.role !== 'super_admin') {
        return false;
      }
    }

    // Class-scoped permissions (teachers can only manage their classes)
    if (permission.startsWith('class:') && this.role === 'teacher') {
      if (context.resourceOwnerId && context.resourceOwnerId !== this.userId) {
        return false;
      }
    }

    // Assignment permissions (students can only submit to their assignments)
    if (permission === 'assignment:submit') {
      // Check if student is enrolled in the class
      return this.isStudentInClass(context);
    }

    return true;
  }

  private isStudentInClass(context: AccessContext): boolean {
    // This would check database for enrollment
    // For now, assume organization membership = class membership
    return Boolean(this.organizationId === context.organizationId);
  }

  canAccessResource(resourceType: string, resourceId: string, action: 'read' | 'write' | 'delete'): boolean {
    const permissionMap = {
      read: `${resourceType}:read`,
      write: `${resourceType}:update`,
      delete: `${resourceType}:delete`
    };

    const permission = permissionMap[action] as Permission;
    return this.hasPermission(permission, { resourceType, resourceId });
  }

  getAllowedActions(resourceType: string): string[] {
    const actions = ['read', 'create', 'update', 'delete'];
    return actions.filter(action => {
      const permission = `${resourceType}:${action}` as Permission;
      return this.hasPermission(permission);
    });
  }
}

// Helper functions for common permission checks
export function createPermissionChecker(user: User | null, organizationId?: string): PermissionChecker | null {
  if (!user) return null;

  // Extract role from user metadata or organization membership
  const role = getUserRole(user, organizationId);
  return new PermissionChecker(role, user.id, organizationId);
}

export function getUserRole(user: User, organizationId?: string): Role {
  // Check for super admin in user metadata
  if (user.privateMetadata?.isSuperAdmin) {
    return 'super_admin';
  }

  // Check organization-specific role
  if (organizationId && user.organizationMemberships) {
    const membership = user.organizationMemberships.find(
      m => m.organization.id === organizationId
    );

    if (membership) {
      switch (membership.role) {
        case 'admin': return 'admin';
        case 'basic_member':
          // Check if user has teacher metadata for this org
          const orgTeachers = user.privateMetadata?.teachers as string[] || [];
          return orgTeachers.includes(organizationId) ? 'teacher' : 'student';
        default: return 'student';
      }
    }
  }

  // Default role based on user metadata
  if (user.privateMetadata?.defaultRole) {
    return user.privateMetadata.defaultRole as Role;
  }

  return 'student';
}

// Middleware helper for API routes
export function requirePermission(permission: Permission, context?: AccessContext) {
  return (req: Request & { permissionChecker?: PermissionChecker }) => {
    if (!req.permissionChecker) {
      throw new Error('Permission checker not initialized');
    }

    if (!req.permissionChecker.hasPermission(permission, context)) {
      throw new Error(`Insufficient permissions: ${permission}`);
    }
  };
}

// React component permission wrapper
export function withPermission<T extends object>(
  Component: React.ComponentType<T>,
  permission: Permission,
  fallback?: React.ComponentType<T>
) {
  return function PermissionWrapper(props: T) {
    // This would use the useAuth hook to check permissions
    // Implementation would depend on React context
    return <Component {...props} />;
  };
}

// Utility for filtering data based on permissions
export function filterByPermissions<T>(
  items: T[],
  checker: PermissionChecker,
  getItemContext: (item: T) => AccessContext
): T[] {
  return items.filter(item => {
    const context = getItemContext(item);
    return checker.hasPermission('read' as Permission, context);
  });
}

// Permission constants for easier usage
export const PERMISSIONS = {
  USER: {
    READ: 'user:read' as Permission,
    UPDATE: 'user:update' as Permission,
    DELETE: 'user:delete' as Permission,
  },
  GAME: {
    CREATE: 'game:create' as Permission,
    READ: 'game:read' as Permission,
    UPDATE: 'game:update' as Permission,
    DELETE: 'game:delete' as Permission,
    ANALYZE: 'game:analyze' as Permission,
    SHARE: 'game:share' as Permission,
  },
  ORGANIZATION: {
    READ: 'org:read' as Permission,
    UPDATE: 'org:update' as Permission,
    DELETE: 'org:delete' as Permission,
    MANAGE_MEMBERS: 'org:manage_members' as Permission,
    MANAGE_BILLING: 'org:manage_billing' as Permission,
    VIEW_ANALYTICS: 'org:view_analytics' as Permission,
  },
  // ... other permission groups
} as const;