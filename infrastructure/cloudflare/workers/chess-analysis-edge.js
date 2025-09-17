/**
 * ChessMind AI Edge Worker - Chess Analysis Optimization
 * Deployed to Cloudflare Edge for global low-latency chess analysis
 */

import { Chess } from 'chess.js';

// Edge KV namespaces for caching
// Bind these in wrangler.toml: CHESS_CACHE, OPENING_BOOK, USER_PREFERENCES

const CACHE_TTL = {
  POSITION_ANALYSIS: 3600, // 1 hour
  OPENING_MOVES: 86400, // 24 hours
  PUZZLE_SOLUTIONS: 7200, // 2 hours
  USER_PREFERENCES: 1800, // 30 minutes
};

const CHESS_ENGINE_ENDPOINTS = {
  primary: 'https://chess-engine-primary.chessmind.ai',
  fallback: 'https://chess-engine-fallback.chessmind.ai',
  regional: {
    'US': 'https://chess-engine-us.chessmind.ai',
    'EU': 'https://chess-engine-eu.chessmind.ai',
    'ASIA': 'https://chess-engine-asia.chessmind.ai',
  }
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    // CORS headers for chess application
    const corsHeaders = {
      'Access-Control-Allow-Origin': 'https://chessmind.ai',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Chess-Position',
      'Access-Control-Max-Age': '86400',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      // Route to appropriate handler
      if (pathname.startsWith('/api/chess/analysis')) {
        return await handleChessAnalysis(request, env, ctx);
      } else if (pathname.startsWith('/api/chess/moves')) {
        return await handleLegalMoves(request, env, ctx);
      } else if (pathname.startsWith('/api/opening/book')) {
        return await handleOpeningBook(request, env, ctx);
      } else if (pathname.startsWith('/api/puzzle/hint')) {
        return await handlePuzzleHint(request, env, ctx);
      } else if (pathname.startsWith('/api/health')) {
        return await handleHealthCheck(request, env, ctx);
      }

      return new Response('Not Found', { status: 404, headers: corsHeaders });

    } catch (error) {
      console.error('Edge Worker Error:', error);

      // Log to analytics
      ctx.waitUntil(logError(error, request, env));

      return new Response(
        JSON.stringify({
          error: 'Internal Server Error',
          timestamp: new Date().toISOString(),
          requestId: crypto.randomUUID()
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders
          }
        }
      );
    }
  }
};

/**
 * Handle chess position analysis with intelligent caching
 */
async function handleChessAnalysis(request, env, ctx) {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const body = await request.json();
  const { fen, depth = 15, multiPv = 3 } = body;

  // Validate FEN position
  if (!isValidFen(fen)) {
    return new Response(
      JSON.stringify({ error: 'Invalid FEN position' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Generate cache key
  const cacheKey = `analysis:${fen}:${depth}:${multiPv}`;

  // Try cache first
  const cached = await env.CHESS_CACHE.get(cacheKey, { type: 'json' });
  if (cached) {
    return new Response(
      JSON.stringify({
        ...cached,
        cached: true,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600'
        }
      }
    );
  }

  // Determine best engine endpoint based on region
  const region = getRegionFromRequest(request);
  const engineEndpoint = getEngineEndpoint(region);

  try {
    // Call chess engine with timeout
    const analysisResponse = await fetchWithTimeout(
      `${engineEndpoint}/analyze`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.CHESS_ENGINE_API_KEY}`
        },
        body: JSON.stringify({ fen, depth, multiPv })
      },
      10000 // 10 second timeout
    );

    if (!analysisResponse.ok) {
      throw new Error(`Engine response: ${analysisResponse.status}`);
    }

    const analysisResult = await analysisResponse.json();

    // Cache the result
    ctx.waitUntil(
      env.CHESS_CACHE.put(
        cacheKey,
        JSON.stringify(analysisResult),
        { expirationTtl: CACHE_TTL.POSITION_ANALYSIS }
      )
    );

    // Log analytics
    ctx.waitUntil(logAnalyticsEvent('chess_analysis', {
      fen,
      depth,
      multiPv,
      region,
      endpoint: engineEndpoint,
      responseTime: Date.now() - startTime
    }, env));

    return new Response(
      JSON.stringify({
        ...analysisResult,
        cached: false,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60'
        }
      }
    );

  } catch (error) {
    // Fallback to secondary engine
    return await tryFallbackAnalysis(fen, depth, multiPv, env, ctx);
  }
}

/**
 * Handle legal moves generation with fast edge computation
 */
async function handleLegalMoves(request, env, ctx) {
  const url = new URL(request.url);
  const fen = url.searchParams.get('fen');

  if (!fen || !isValidFen(fen)) {
    return new Response(
      JSON.stringify({ error: 'Invalid or missing FEN position' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const cacheKey = `moves:${fen}`;

  // Check cache
  const cached = await env.CHESS_CACHE.get(cacheKey, { type: 'json' });
  if (cached) {
    return new Response(JSON.stringify(cached), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  }

  try {
    // Generate moves using chess.js (fast edge computation)
    const chess = new Chess(fen);
    const legalMoves = chess.moves({ verbose: true });

    const result = {
      fen,
      moves: legalMoves,
      moveCount: legalMoves.length,
      inCheck: chess.inCheck(),
      inCheckmate: chess.isCheckmate(),
      inStalemate: chess.isStalemate(),
      gameOver: chess.isGameOver(),
      timestamp: new Date().toISOString()
    };

    // Cache the result
    ctx.waitUntil(
      env.CHESS_CACHE.put(
        cacheKey,
        JSON.stringify(result),
        { expirationTtl: CACHE_TTL.POSITION_ANALYSIS }
      )
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600'
      }
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to generate legal moves' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Handle opening book queries with global caching
 */
async function handleOpeningBook(request, env, ctx) {
  const url = new URL(request.url);
  const fen = url.searchParams.get('fen');
  const format = url.searchParams.get('format') || 'json';

  if (!fen) {
    return new Response(
      JSON.stringify({ error: 'FEN position required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const cacheKey = `opening:${fen}:${format}`;

  // Check opening book cache
  const cached = await env.OPENING_BOOK.get(cacheKey, { type: 'json' });
  if (cached) {
    return new Response(JSON.stringify(cached), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  }

  try {
    // Query opening book database
    const openingData = await queryOpeningDatabase(fen, env);

    if (!openingData) {
      return new Response(
        JSON.stringify({
          error: 'Position not found in opening book',
          fen
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Cache the result with long TTL
    ctx.waitUntil(
      env.OPENING_BOOK.put(
        cacheKey,
        JSON.stringify(openingData),
        { expirationTtl: CACHE_TTL.OPENING_MOVES }
      )
    );

    return new Response(JSON.stringify(openingData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=86400'
      }
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Opening book query failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Handle puzzle hints with intelligent caching
 */
async function handlePuzzleHint(request, env, ctx) {
  const url = new URL(request.url);
  const puzzleId = url.searchParams.get('id');
  const hintLevel = url.searchParams.get('level') || '1';

  if (!puzzleId) {
    return new Response(
      JSON.stringify({ error: 'Puzzle ID required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const cacheKey = `hint:${puzzleId}:${hintLevel}`;

  // Check cache
  const cached = await env.CHESS_CACHE.get(cacheKey, { type: 'json' });
  if (cached) {
    return new Response(JSON.stringify(cached), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=7200'
      }
    });
  }

  try {
    // Generate progressive hint based on level
    const hint = await generatePuzzleHint(puzzleId, parseInt(hintLevel), env);

    // Cache the hint
    ctx.waitUntil(
      env.CHESS_CACHE.put(
        cacheKey,
        JSON.stringify(hint),
        { expirationTtl: CACHE_TTL.PUZZLE_SOLUTIONS }
      )
    );

    return new Response(JSON.stringify(hint), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=7200'
      }
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to generate hint' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Health check endpoint
 */
async function handleHealthCheck(request, env, ctx) {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    region: getRegionFromRequest(request),
    version: '1.0.0',
    services: {
      cache: 'operational',
      openingBook: 'operational',
      chessEngine: 'operational'
    }
  };

  // Test cache connectivity
  try {
    await env.CHESS_CACHE.get('health-check');
    health.services.cache = 'operational';
  } catch (error) {
    health.services.cache = 'degraded';
    health.status = 'degraded';
  }

  // Test opening book connectivity
  try {
    await env.OPENING_BOOK.get('health-check');
    health.services.openingBook = 'operational';
  } catch (error) {
    health.services.openingBook = 'degraded';
    health.status = 'degraded';
  }

  return new Response(JSON.stringify(health), {
    status: health.status === 'healthy' ? 200 : 503,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    }
  });
}

// Utility Functions

function isValidFen(fen) {
  try {
    const chess = new Chess(fen);
    return true;
  } catch (error) {
    return false;
  }
}

function getRegionFromRequest(request) {
  const cf = request.cf;
  if (!cf) return 'UNKNOWN';

  const country = cf.country;
  if (['US', 'CA', 'MX'].includes(country)) return 'US';
  if (['GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE'].includes(country)) return 'EU';
  if (['JP', 'KR', 'CN', 'IN', 'SG', 'AU'].includes(country)) return 'ASIA';

  return 'US'; // Default fallback
}

function getEngineEndpoint(region) {
  return CHESS_ENGINE_ENDPOINTS.regional[region] || CHESS_ENGINE_ENDPOINTS.primary;
}

async function fetchWithTimeout(url, options, timeout) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function tryFallbackAnalysis(fen, depth, multiPv, env, ctx) {
  try {
    const fallbackResponse = await fetchWithTimeout(
      `${CHESS_ENGINE_ENDPOINTS.fallback}/analyze`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.CHESS_ENGINE_API_KEY}`
        },
        body: JSON.stringify({ fen, depth: Math.min(depth, 10), multiPv })
      },
      15000
    );

    const result = await fallbackResponse.json();

    return new Response(
      JSON.stringify({
        ...result,
        fallback: true,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=300'
        }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({
        error: 'All chess engines unavailable',
        timestamp: new Date().toISOString()
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

async function queryOpeningDatabase(fen, env) {
  // This would query a comprehensive opening database
  // For demo purposes, returning mock data
  return {
    fen,
    opening: "Italian Game",
    eco: "C50",
    moves: [
      { move: "Nf3", frequency: 45, score: 0.2 },
      { move: "d3", frequency: 30, score: 0.1 },
      { move: "0-0", frequency: 20, score: 0.15 }
    ],
    games: 15420,
    whiteWins: 6832,
    blackWins: 4915,
    draws: 3673
  };
}

async function generatePuzzleHint(puzzleId, level, env) {
  // Generate progressive hints based on level
  const hints = {
    1: "Look for tactical motifs in the position",
    2: "Consider piece sacrifices to expose the king",
    3: "The solution involves a knight fork"
  };

  return {
    puzzleId,
    hintLevel: level,
    hint: hints[level] || "No more hints available",
    maxLevel: 3
  };
}

async function logError(error, request, env) {
  // Log to analytics service
  try {
    await fetch('https://analytics.chessmind.ai/errors', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.ANALYTICS_API_KEY}`
      },
      body: JSON.stringify({
        error: error.message,
        stack: error.stack,
        url: request.url,
        method: request.method,
        timestamp: new Date().toISOString(),
        userAgent: request.headers.get('User-Agent'),
        country: request.cf?.country,
        colo: request.cf?.colo
      })
    });
  } catch (logError) {
    console.error('Failed to log error:', logError);
  }
}

async function logAnalyticsEvent(event, data, env) {
  try {
    await fetch('https://analytics.chessmind.ai/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.ANALYTICS_API_KEY}`
      },
      body: JSON.stringify({
        event,
        data,
        timestamp: new Date().toISOString()
      })
    });
  } catch (error) {
    console.error('Failed to log analytics:', error);
  }
}