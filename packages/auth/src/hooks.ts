import { useUser, useAuth as useClerkAuth, useOrganization } from '@clerk/nextjs';
import { useCallback, useEffect, useState } from 'react';

// Enhanced user hook with chess-specific data
export function useAuth() {
  const { user, isLoaded: userLoaded, isSignedIn } = useUser();
  const { signOut, getToken } = useClerkAuth();
  const { organization, isLoaded: orgLoaded } = useOrganization();

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (userLoaded && orgLoaded) {
      setIsLoading(false);
    }
  }, [userLoaded, orgLoaded]);

  const getUserRole = useCallback(() => {
    if (!organization || !user) return 'student';

    const membership = organization.memberships?.find(
      m => m.publicUserData?.userId === user.id
    );

    return membership?.role || 'student';
  }, [organization, user]);

  const hasPermission = useCallback((permission: string) => {
    const role = getUserRole();

    const permissions = {
      student: ['view:games', 'create:games', 'view:puzzles', 'attempt:puzzles'],
      teacher: [
        'view:games', 'create:games', 'view:puzzles', 'attempt:puzzles',
        'create:assignments', 'view:student_progress', 'manage:class'
      ],
      admin: [
        'view:games', 'create:games', 'view:puzzles', 'attempt:puzzles',
        'create:assignments', 'view:student_progress', 'manage:class',
        'manage:organization', 'view:analytics', 'manage:billing'
      ]
    };

    return permissions[role as keyof typeof permissions]?.includes(permission) || false;
  }, [getUserRole]);

  const signOutWithRedirect = useCallback(async () => {
    await signOut({ redirectUrl: '/' });
  }, [signOut]);

  return {
    user,
    organization,
    isSignedIn,
    isLoading,
    role: getUserRole(),
    hasPermission,
    signOut: signOutWithRedirect,
    getToken,
  };
}

// Organization management hook
export function useOrganizationManagement() {
  const { organization } = useOrganization();
  const { user } = useUser();

  const isOwner = organization?.createdBy === user?.id;
  const isAdmin = isOwner || organization?.memberships?.some(
    m => m.publicUserData?.userId === user?.id && m.role === 'admin'
  );

  const canManageMembers = isAdmin;
  const canManageBilling = isOwner;
  const canViewAnalytics = isAdmin;

  return {
    organization,
    isOwner,
    isAdmin,
    canManageMembers,
    canManageBilling,
    canViewAnalytics,
  };
}

// User preferences hook
export function useUserPreferences() {
  const [preferences, setPreferences] = useState({
    theme: 'light',
    boardTheme: 'wood',
    pieceSet: 'standard',
    soundEnabled: true,
    autoAnalysis: true,
    coachingLevel: 'intermediate',
    notifications: {
      email: true,
      push: true,
      training: true,
      achievements: true,
    },
  });

  const updatePreference = useCallback((key: string, value: any) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const updateNestedPreference = useCallback((path: string[], value: any) => {
    setPreferences(prev => {
      const updated = { ...prev };
      let current = updated;

      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i] as keyof typeof current] = {
          ...current[path[i] as keyof typeof current]
        };
      }

      (current as any)[path[path.length - 1]] = value;
      return updated;
    });
  }, []);

  return {
    preferences,
    updatePreference,
    updateNestedPreference,
  };
}

// Session management
export function useSession() {
  const { getToken } = useClerkAuth();
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  const refreshToken = useCallback(async () => {
    try {
      const token = await getToken();
      setSessionToken(token);
      return token;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      return null;
    }
  }, [getToken]);

  useEffect(() => {
    refreshToken();
  }, [refreshToken]);

  return {
    sessionToken,
    refreshToken,
  };
}