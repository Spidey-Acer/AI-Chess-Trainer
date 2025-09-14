import { authMiddleware } from '@clerk/nextjs';
import { NextResponse } from 'next/server';

// This example protects all routes including api/trpc routes
// Please edit this to allow other routes to be public as needed.
// See https://clerk.com/docs/references/nextjs/auth-middleware for more information about configuring your Middleware
export default authMiddleware({
  // Routes that can be accessed while signed out
  publicRoutes: [
    '/',
    '/sign-in(.*)',
    '/sign-up(.*)',
    '/about',
    '/features',
    '/pricing',
    '/blog(.*)',
    '/legal(.*)',
    '/api/webhooks(.*)',
    '/api/health',
  ],

  // Routes that can always be accessed, and have
  // no authentication information
  ignoredRoutes: [
    '/api/webhooks/clerk',
    '/api/webhooks/stripe',
    '/api/health',
    '/_next/static(.*)',
    '/_next/image(.*)',
    '/favicon.ico',
    '/robots.txt',
    '/sitemap.xml',
  ],

  // Add custom logic for protected routes
  beforeAuth: (req) => {
    // Add any custom logic here
    return NextResponse.next();
  },

  afterAuth(auth, req) {
    const { userId, orgId } = auth;
    const isPublicRoute = req.nextUrl.pathname === '/' ||
                         req.nextUrl.pathname.startsWith('/sign-') ||
                         req.nextUrl.pathname.startsWith('/about') ||
                         req.nextUrl.pathname.startsWith('/features') ||
                         req.nextUrl.pathname.startsWith('/pricing') ||
                         req.nextUrl.pathname.startsWith('/blog') ||
                         req.nextUrl.pathname.startsWith('/legal');

    // If user is signed in and accessing public routes, redirect to dashboard
    if (userId && isPublicRoute && req.nextUrl.pathname === '/') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // If user is not signed in and accessing protected routes, redirect to sign-in
    if (!userId && !isPublicRoute) {
      return NextResponse.redirect(new URL('/sign-in', req.url));
    }

    // Check for organization access on protected org routes
    if (req.nextUrl.pathname.startsWith('/org/') && !orgId) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // Add custom headers for security
    const response = NextResponse.next();
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-XSS-Protection', '1; mode=block');

    return response;
  },
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};