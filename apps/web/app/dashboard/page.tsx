import { UserButton } from '@clerk/nextjs';
import { currentUser } from '@clerk/nextjs/server';

export default async function DashboardPage() {
  const user = await currentUser();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                ChessMind AI Dashboard
              </h1>
              <p className="text-gray-600">
                Welcome back, {user?.firstName || 'Chess Player'}!
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-10 h-10"
                  }
                }}
                afterSignOutUrl="/"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="border-4 border-dashed border-gray-200 rounded-lg p-8">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Authentication System Ready! ✅
              </h2>
              <p className="text-gray-600 mb-6">
                Session 3 (Authentication & Authorization) has been completed successfully.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    🔐 Clerk Authentication
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Complete authentication system with social logins, webhooks, and secure session management
                  </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    👥 Multi-tenancy
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Organization-based multi-tenancy with data isolation and role-based access control
                  </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    🛡️ RBAC Security
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Comprehensive role-based permissions with student, teacher, admin, and super admin roles
                  </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    📧 Invitations
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Organization invitation system with email notifications and secure token verification
                  </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    🔒 Route Protection
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Advanced middleware for protecting routes, handling redirects, and security headers
                  </p>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    📋 GDPR Compliance
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Complete GDPR implementation with consent management, data export, and deletion utilities
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <p className="text-sm text-gray-500">
                  User ID: {user?.id}<br />
                  Email: {user?.emailAddresses[0]?.emailAddress}<br />
                  Status: Authenticated ✅
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}