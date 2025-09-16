import { NextRequest } from 'next/server'
import { createMocks } from 'node-mocks-http'

/**
 * Test utilities for API route testing
 */

export function createMockNextRequest(options: {
  method?: string
  url?: string
  headers?: Record<string, string>
  body?: any
  searchParams?: Record<string, string>
}): NextRequest {
  const { method = 'GET', url = 'http://localhost:3000', headers = {}, body, searchParams = {} } = options

  const urlObj = new URL(url)
  Object.entries(searchParams).forEach(([key, value]) => {
    urlObj.searchParams.set(key, value)
  })

  const request = new NextRequest(urlObj.toString(), {
    method,
    headers: new Headers(headers),
    body: body ? JSON.stringify(body) : undefined,
  })

  return request
}

export function createMockResponse() {
  return {
    json: vi.fn().mockImplementation((data) => ({
      json: () => Promise.resolve(data),
      status: 200,
    })),
    status: vi.fn().mockReturnThis(),
  }
}

export async function testApiRoute(
  handler: (req: NextRequest) => Promise<Response>,
  options: {
    method?: string
    url?: string
    headers?: Record<string, string>
    body?: any
    searchParams?: Record<string, string>
  }
) {
  const request = createMockNextRequest(options)
  const response = await handler(request)

  return {
    status: response.status,
    headers: response.headers,
    body: response.body ? await response.json() : null,
  }
}

// Mock authentication for tests
export function mockAuth(userId: string = 'test-user-id') {
  vi.mock('@clerk/nextjs', () => ({
    auth: () => ({
      userId,
      sessionId: 'test-session-id',
    }),
    getAuth: () => ({
      userId,
      sessionId: 'test-session-id',
    }),
  }))
}

// Mock database for tests
export function mockDatabase() {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
    game: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
    organization: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  vi.mock('@chessmind/database', () => ({
    db: mockPrisma,
  }))

  return mockPrisma
}

// Helper to test protected routes
export async function testProtectedRoute(
  handler: (req: NextRequest) => Promise<Response>,
  options: Parameters<typeof testApiRoute>[1] = {}
) {
  // Test without authentication
  vi.mock('@clerk/nextjs', () => ({
    auth: () => ({ userId: null }),
  }))

  const unauthenticatedResponse = await testApiRoute(handler, options)

  // Test with authentication
  mockAuth('test-user-id')
  const authenticatedResponse = await testApiRoute(handler, options)

  return {
    unauthenticated: unauthenticatedResponse,
    authenticated: authenticatedResponse,
  }
}