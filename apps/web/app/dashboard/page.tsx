import { UserButton } from '@clerk/nextjs';
import { currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';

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
          {/* Quick Access Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Link href="/chess" className="group">
              <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-blue-500">
                <div className="flex items-center">
                  <div className="text-3xl mr-4">♕</div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 group-hover:text-blue-600">
                      Play Chess
                    </h3>
                    <p className="text-gray-600 text-sm">Interactive chess board with engine analysis</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/analysis" className="group">
              <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-green-500">
                <div className="flex items-center">
                  <div className="text-3xl mr-4">📊</div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 group-hover:text-green-600">
                      Game Analysis
                    </h3>
                    <p className="text-gray-600 text-sm">Deep analysis with AI-powered insights</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/voice-coach" className="group">
              <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-purple-500">
                <div className="flex items-center">
                  <div className="text-3xl mr-4">🎤</div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 group-hover:text-purple-600">
                      Voice Coach
                    </h3>
                    <p className="text-gray-600 text-sm">Interactive voice-powered chess coaching</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/billing" className="group">
              <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-orange-500">
                <div className="flex items-center">
                  <div className="text-3xl mr-4">💳</div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 group-hover:text-orange-600">
                      Subscription
                    </h3>
                    <p className="text-gray-600 text-sm">Manage your ChessMind AI subscription</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>

          {/* Secondary Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Link href="/dashboard/training" className="group">
              <div className="bg-white p-4 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-indigo-500">
                <div className="flex items-center">
                  <div className="text-2xl mr-3">🎯</div>
                  <div>
                    <h4 className="font-medium text-gray-900 group-hover:text-indigo-600">Training</h4>
                    <p className="text-gray-600 text-xs">Personalized training sessions</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/school" className="group">
              <div className="bg-white p-4 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-teal-500">
                <div className="flex items-center">
                  <div className="text-2xl mr-3">🏫</div>
                  <div>
                    <h4 className="font-medium text-gray-900 group-hover:text-teal-600">School</h4>
                    <p className="text-gray-600 text-xs">Classroom management tools</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/profile" className="group">
              <div className="bg-white p-4 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border-l-4 border-pink-500">
                <div className="flex items-center">
                  <div className="text-2xl mr-3">👤</div>
                  <div>
                    <h4 className="font-medium text-gray-900 group-hover:text-pink-600">Profile</h4>
                    <p className="text-gray-600 text-xs">Progress and statistics</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>

          {/* Implementation Status */}
          <div className="bg-white rounded-lg shadow-sm border p-8">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                🚀 ChessMind AI Development Progress
              </h2>
              <p className="text-gray-600 mb-6">
                Advanced chess training platform with AI-powered features
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
                {/* Completed Features */}
                <div className="bg-green-50 border border-green-200 p-6 rounded-lg">
                  <div className="flex items-center mb-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                      ✓
                    </div>
                    <h3 className="text-lg font-medium text-green-900">
                      Core Systems
                    </h3>
                  </div>
                  <ul className="text-green-800 text-sm space-y-1">
                    <li>• Authentication & Security</li>
                    <li>• Chess Engine Integration</li>
                    <li>• Payment & Subscriptions</li>
                    <li>• Adaptive Learning AI</li>
                    <li>• Game Analysis Dashboard</li>
                  </ul>
                </div>

                <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
                  <div className="flex items-center mb-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                      🚀
                    </div>
                    <h3 className="text-lg font-medium text-blue-900">
                      AI Features
                    </h3>
                  </div>
                  <ul className="text-blue-800 text-sm space-y-1">
                    <li>• Claude API Integration</li>
                    <li>• Natural Language Coaching</li>
                    <li>• Mistake Pattern Analysis</li>
                    <li>• Performance Prediction</li>
                    <li>• Weakness Identification</li>
                  </ul>
                </div>

                <div className="bg-purple-50 border border-purple-200 p-6 rounded-lg">
                  <div className="flex items-center mb-3">
                    <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                      🎯
                    </div>
                    <h3 className="text-lg font-medium text-purple-900">
                      Learning Engine
                    </h3>
                  </div>
                  <ul className="text-purple-800 text-sm space-y-1">
                    <li>• Bayesian Skill Tracking</li>
                    <li>• Spaced Repetition</li>
                    <li>• Content Recommendation</li>
                    <li>• Difficulty Adjustment</li>
                    <li>• Progress Analytics</li>
                  </ul>
                </div>

                <div className="bg-orange-50 border border-orange-200 p-6 rounded-lg">
                  <div className="flex items-center mb-3">
                    <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                      ⚙️
                    </div>
                    <h3 className="text-lg font-medium text-orange-900">
                      Enterprise Ready
                    </h3>
                  </div>
                  <ul className="text-orange-800 text-sm space-y-1">
                    <li>• Multi-tenant Architecture</li>
                    <li>• School Management</li>
                    <li>• External Integrations</li>
                    <li>• Webhook System</li>
                    <li>• GDPR Compliance</li>
                  </ul>
                </div>
              </div>

              {/* Progress Indicator */}
              <div className="mt-8 bg-gray-50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Development Progress</span>
                  <span className="text-sm text-gray-600">65% Complete</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full" style={{ width: '65%' }}></div>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  Core backend systems and AI features complete. Frontend UI components in active development.
                </p>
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