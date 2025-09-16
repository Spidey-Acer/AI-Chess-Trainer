#!/usr/bin/env node

/**
 * Load Testing and Performance Validation Script
 *
 * This script performs comprehensive load testing to validate
 * the production readiness of ChessMind AI platform.
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('error_rate');
const responseTime = new Trend('response_time');
const requestCount = new Counter('total_requests');
const authSuccessRate = new Rate('auth_success_rate');
const chessAnalysisTime = new Trend('chess_analysis_time');
const aiCoachResponseTime = new Trend('ai_coach_response_time');

// Test configuration
export const options = {
  scenarios: {
    // Ramp-up test: gradually increase load
    ramp_up: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 50 },   // Ramp up to 50 users over 2 minutes
        { duration: '5m', target: 50 },   // Stay at 50 users for 5 minutes
        { duration: '3m', target: 100 },  // Ramp up to 100 users over 3 minutes
        { duration: '10m', target: 100 }, // Stay at 100 users for 10 minutes
        { duration: '2m', target: 200 },  // Spike to 200 users
        { duration: '5m', target: 200 },  // Sustain spike for 5 minutes
        { duration: '2m', target: 0 },    // Ramp down
      ],
    },

    // Stress test: find breaking point
    stress_test: {
      executor: 'ramping-vus',
      startTime: '30m',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 100 },  // Warm up
        { duration: '5m', target: 100 },
        { duration: '2m', target: 200 },  // Scale up
        { duration: '5m', target: 200 },
        { duration: '2m', target: 300 },  // Scale up more
        { duration: '5m', target: 300 },
        { duration: '2m', target: 400 },  // Find breaking point
        { duration: '5m', target: 400 },
        { duration: '2m', target: 0 },    // Recovery
      ],
    },

    // Spike test: sudden traffic increase
    spike_test: {
      executor: 'ramping-vus',
      startTime: '45m',
      startVUs: 50,
      stages: [
        { duration: '10s', target: 1000 }, // Sudden spike
        { duration: '1m', target: 1000 },  // Sustain spike
        { duration: '10s', target: 50 },   // Return to normal
      ],
    },
  },

  // Performance thresholds
  thresholds: {
    // 95% of requests should complete within 800ms
    'http_req_duration': ['p(95)<800'],

    // Error rate should be less than 1%
    'error_rate': ['rate<0.01'],

    // Authentication should succeed >99% of the time
    'auth_success_rate': ['rate>0.99'],

    // Chess analysis should complete within 5 seconds for 95% of requests
    'chess_analysis_time': ['p(95)<5000'],

    // AI coach should respond within 3 seconds for 95% of requests
    'ai_coach_response_time': ['p(95)<3000'],

    // HTTP errors should be less than 1%
    'http_req_failed': ['rate<0.01'],
  },

  // Test environment
  ext: {
    loadimpact: {
      projectID: 3639429,
      name: 'ChessMind AI Load Test',
    },
  },
};

// Test data
const TEST_USERS = [
  { email: 'test1@chessmind.ai', password: 'TestPassword123!' },
  { email: 'test2@chessmind.ai', password: 'TestPassword123!' },
  { email: 'test3@chessmind.ai', password: 'TestPassword123!' },
  // Add more test users as needed
];

const TEST_GAMES = [
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O',
  '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e6 7.f3 b5 8.Qd2 Bb7',
];

const BASE_URL = __ENV.BASE_URL || 'https://chessmind.ai';

// Main test function
export default function() {
  const testUser = TEST_USERS[Math.floor(Math.random() * TEST_USERS.length)];

  // Test scenario selection (weighted probabilities)
  const scenario = Math.random();

  if (scenario < 0.3) {
    // 30% - Authentication flow
    testAuthenticationFlow(testUser);
  } else if (scenario < 0.6) {
    // 30% - Game analysis
    testGameAnalysis();
  } else if (scenario < 0.8) {
    // 20% - AI coach interaction
    testAICoachInteraction();
  } else if (scenario < 0.9) {
    // 10% - Puzzle solving
    testPuzzleSolving();
  } else {
    // 10% - Dashboard browsing
    testDashboardBrowsing();
  }

  sleep(1); // Think time between requests
}

// Test authentication flow
function testAuthenticationFlow(testUser) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '30s',
  };

  // 1. Load login page
  let response = http.get(`${BASE_URL}/sign-in`, params);
  check(response, {
    'login page loads': (r) => r.status === 200,
    'login page response time < 2s': (r) => r.timings.duration < 2000,
  });

  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);

  if (response.status !== 200) return;

  sleep(1);

  // 2. Perform login
  const loginData = {
    email: testUser.email,
    password: testUser.password,
  };

  response = http.post(`${BASE_URL}/api/auth/sign-in`, JSON.stringify(loginData), params);

  const loginSuccess = check(response, {
    'login successful': (r) => r.status === 200,
    'login response time < 3s': (r) => r.timings.duration < 3000,
  });

  authSuccessRate.add(loginSuccess);
  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);

  if (!loginSuccess) return;

  // Extract auth token for subsequent requests
  const authToken = response.json('token') || response.headers['Set-Cookie'];

  sleep(1);

  // 3. Load dashboard
  const authHeaders = {
    ...params.headers,
    'Authorization': `Bearer ${authToken}`,
  };

  response = http.get(`${BASE_URL}/dashboard`, { headers: authHeaders });
  check(response, {
    'dashboard loads': (r) => r.status === 200,
    'dashboard response time < 2s': (r) => r.timings.duration < 2000,
  });

  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);
}

// Test game analysis functionality
function testGameAnalysis() {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '60s', // Analysis can take longer
  };

  const testGame = TEST_GAMES[Math.floor(Math.random() * TEST_GAMES.length)];

  // Submit game for analysis
  const analysisData = {
    pgn: testGame,
    depth: Math.floor(Math.random() * 10) + 10, // Random depth 10-20
  };

  const startTime = Date.now();
  const response = http.post(`${BASE_URL}/api/analysis`, JSON.stringify(analysisData), params);
  const analysisTime = Date.now() - startTime;

  const analysisSuccess = check(response, {
    'analysis submitted': (r) => r.status === 200 || r.status === 201,
    'analysis response time < 10s': (r) => r.timings.duration < 10000,
  });

  chessAnalysisTime.add(analysisTime);
  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);

  if (analysisSuccess && response.json('id')) {
    sleep(2);

    // Check analysis status
    const statusResponse = http.get(`${BASE_URL}/api/analysis/${response.json('id')}`, params);
    check(statusResponse, {
      'analysis status retrieved': (r) => r.status === 200,
    });

    errorRate.add(statusResponse.status >= 400);
    responseTime.add(statusResponse.timings.duration);
    requestCount.add(1);
  }
}

// Test AI coach interaction
function testAICoachInteraction() {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '30s',
  };

  const questions = [
    'What is the best opening for beginners?',
    'How do I improve my endgame technique?',
    'Explain the concept of pawn structure',
    'What are the key tactical patterns I should know?',
    'How do I calculate variations effectively?',
  ];

  const question = questions[Math.floor(Math.random() * questions.length)];

  const aiCoachData = {
    message: question,
    context: 'general_chess_advice',
    difficulty: 'intermediate',
  };

  const startTime = Date.now();
  const response = http.post(`${BASE_URL}/api/ai-coach/chat`, JSON.stringify(aiCoachData), params);
  const responseTimeMs = Date.now() - startTime;

  check(response, {
    'AI coach responds': (r) => r.status === 200,
    'AI coach response time < 5s': (r) => r.timings.duration < 5000,
    'AI coach provides answer': (r) => r.json('message') && r.json('message').length > 10,
  });

  aiCoachResponseTime.add(responseTimeMs);
  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);
}

// Test puzzle solving flow
function testPuzzleSolving() {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '30s',
  };

  // 1. Get random puzzles
  const puzzleParams = {
    theme: 'tactical',
    difficulty: Math.floor(Math.random() * 400) + 1200, // Rating 1200-1600
    count: 5,
  };

  let response = http.get(`${BASE_URL}/api/puzzles?${new URLSearchParams(puzzleParams)}`, params);

  check(response, {
    'puzzles retrieved': (r) => r.status === 200,
    'puzzles response time < 2s': (r) => r.timings.duration < 2000,
  });

  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);

  if (response.status !== 200) return;

  const puzzles = response.json('puzzles') || [];
  if (puzzles.length === 0) return;

  sleep(1);

  // 2. Submit solution attempt
  const puzzle = puzzles[0];
  const attemptData = {
    puzzleId: puzzle.id,
    moves: ['e2e4'], // Simplified test move
    timeSpent: Math.floor(Math.random() * 30000) + 5000, // 5-35 seconds
  };

  response = http.post(`${BASE_URL}/api/puzzles/attempt`, JSON.stringify(attemptData), params);

  check(response, {
    'puzzle attempt submitted': (r) => r.status === 200,
    'puzzle attempt response time < 3s': (r) => r.timings.duration < 3000,
  });

  errorRate.add(response.status >= 400);
  responseTime.add(response.timings.duration);
  requestCount.add(1);
}

// Test dashboard browsing
function testDashboardBrowsing() {
  const params = {
    headers: {
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '30s',
  };

  const dashboardPages = [
    '/dashboard',
    '/dashboard/analysis',
    '/dashboard/training',
    '/dashboard/puzzles',
    '/dashboard/games',
  ];

  // Browse through dashboard pages
  for (const page of dashboardPages) {
    const response = http.get(`${BASE_URL}${page}`, params);

    check(response, {
      [`${page} loads`]: (r) => r.status === 200,
      [`${page} response time < 3s`]: (r) => r.timings.duration < 3000,
    });

    errorRate.add(response.status >= 400);
    responseTime.add(response.timings.duration);
    requestCount.add(1);

    sleep(2); // Simulate user reading time
  }
}

// Setup function - runs once at the beginning
export function setup() {
  console.log('🚀 Starting ChessMind AI Load Test');
  console.log(`Target URL: ${BASE_URL}`);
  console.log('Test scenarios: Authentication, Game Analysis, AI Coach, Puzzles, Dashboard');

  // Warm up the application
  const warmupResponse = http.get(`${BASE_URL}/api/health`);
  if (warmupResponse.status !== 200) {
    console.error('❌ Application health check failed - aborting test');
    throw new Error('Application not ready for load testing');
  }

  console.log('✅ Application warmup successful');
  return { baseUrl: BASE_URL };
}

// Teardown function - runs once at the end
export function teardown(data) {
  console.log('🏁 Load test completed');
  console.log('Check the results for performance metrics and threshold violations');
}

// Handle summary - custom summary processing
export function handleSummary(data) {
  return {
    'load-test-results.json': JSON.stringify(data, null, 2),
    'load-test-summary.html': generateHtmlReport(data),
    stdout: generateConsoleReport(data),
  };
}

// Generate HTML report
function generateHtmlReport(data) {
  const metrics = data.metrics;

  return `
<!DOCTYPE html>
<html>
<head>
    <title>ChessMind AI Load Test Results</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .metric { margin: 10px 0; padding: 10px; border-left: 4px solid #007cba; }
        .passed { border-color: green; background: #f0fff0; }
        .failed { border-color: red; background: #fff0f0; }
        .summary { background: #f5f5f5; padding: 15px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <h1>ChessMind AI Load Test Results</h1>

    <div class="summary">
        <h2>Test Summary</h2>
        <p>Total Duration: ${Math.round(data.state.testRunDurationMs / 1000)}s</p>
        <p>Total Requests: ${Math.round(metrics.http_reqs.values.count)}</p>
        <p>Average Response Time: ${Math.round(metrics.http_req_duration.values.avg)}ms</p>
        <p>95th Percentile: ${Math.round(metrics.http_req_duration.values['p(95)'])}ms</p>
        <p>Error Rate: ${(metrics.http_req_failed.values.rate * 100).toFixed(2)}%</p>
    </div>

    <h2>Performance Metrics</h2>
    ${Object.entries(metrics).map(([key, metric]) => `
        <div class="metric ${metric.thresholds ?
          (Object.values(metric.thresholds).every(t => t.ok) ? 'passed' : 'failed') :
          ''
        }">
            <strong>${key}</strong>: ${JSON.stringify(metric.values, null, 2)}
        </div>
    `).join('')}

    <h2>Threshold Results</h2>
    ${Object.entries(data.thresholds).map(([key, threshold]) => `
        <div class="metric ${threshold.ok ? 'passed' : 'failed'}">
            <strong>${key}</strong>: ${threshold.ok ? 'PASSED' : 'FAILED'}
        </div>
    `).join('')}
</body>
</html>
  `;
}

// Generate console report
function generateConsoleReport(data) {
  const metrics = data.metrics;

  return `
📊 LOAD TEST SUMMARY
====================

🎯 Performance Targets:
• 95% requests < 800ms: ${data.thresholds['http_req_duration'].ok ? '✅ PASSED' : '❌ FAILED'}
• Error rate < 1%: ${data.thresholds['error_rate'].ok ? '✅ PASSED' : '❌ FAILED'}
• Auth success > 99%: ${data.thresholds['auth_success_rate'].ok ? '✅ PASSED' : '❌ FAILED'}

📈 Key Metrics:
• Total Requests: ${Math.round(metrics.http_reqs.values.count)}
• Average Response Time: ${Math.round(metrics.http_req_duration.values.avg)}ms
• 95th Percentile: ${Math.round(metrics.http_req_duration.values['p(95)'])}ms
• Error Rate: ${(metrics.http_req_failed.values.rate * 100).toFixed(2)}%

🚀 Chess-Specific Metrics:
• Chess Analysis (95th): ${Math.round(metrics.chess_analysis_time ? metrics.chess_analysis_time.values['p(95)'] : 0)}ms
• AI Coach Response (95th): ${Math.round(metrics.ai_coach_response_time ? metrics.ai_coach_response_time.values['p(95)'] : 0)}ms

${Object.values(data.thresholds).every(t => t.ok) ?
  '🎉 ALL PERFORMANCE TARGETS MET!' :
  '⚠️  Some performance targets not met - review results'
}
`;
}