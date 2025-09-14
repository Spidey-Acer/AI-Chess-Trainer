import Link from 'next/link';
import { auth } from '@clerk/nextjs';

export default function HomePage() {
  const { userId } = auth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
            ChessMind AI
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Master chess with AI-powered coaching, personalized training, and comprehensive analysis
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            {userId ? (
              <Link
                href="/dashboard"
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg text-lg font-medium transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-up"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg text-lg font-medium transition-colors"
                >
                  Start Learning
                </Link>
                <Link
                  href="/sign-in"
                  className="bg-white hover:bg-gray-50 text-blue-600 px-8 py-3 rounded-lg text-lg font-medium border-2 border-blue-600 transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-lg">
              <div className="text-3xl mb-4">🤖</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                AI-Powered Coaching
              </h3>
              <p className="text-gray-600">
                Get personalized feedback and explanations from our advanced AI coach
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg">
              <div className="text-3xl mb-4">🏫</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                School Programs
              </h3>
              <p className="text-gray-600">
                Complete chess education platform for schools and chess clubs
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg">
              <div className="text-3xl mb-4">📊</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Performance Analytics
              </h3>
              <p className="text-gray-600">
                Track your progress with detailed analytics and insights
              </p>
            </div>
          </div>

          <div className="mt-12 p-6 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="text-lg font-medium text-green-800 mb-2">
              🎉 Session 3 Complete: Authentication & Authorization
            </h3>
            <p className="text-green-700">
              Secure authentication system with multi-tenancy, RBAC, and GDPR compliance is now ready!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}