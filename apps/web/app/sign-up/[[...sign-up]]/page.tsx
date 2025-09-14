import { SignUp } from '@clerk/nextjs';

export default function Page() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Join ChessMind AI
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Start your journey to chess mastery with AI-powered training
          </p>
        </div>
        <div className="flex justify-center">
          <SignUp
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "shadow-lg border-0",
              },
            }}
            path="/sign-up"
            routing="path"
            signInUrl="/sign-in"
            afterSignInUrl="/dashboard"
            afterSignUpUrl="/onboarding"
          />
        </div>
      </div>
    </div>
  );
}