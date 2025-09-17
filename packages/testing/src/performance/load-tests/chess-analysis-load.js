import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const analysisResponseTime = new Trend('analysis_response_time');
const analysisSuccessRate = new Rate('analysis_success_rate');
const engineResponseTime = new Trend('engine_response_time');

// Test configuration
export const options = {
  scenarios: {
    // Ramp up test - gradually increase load
    ramp_up: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 10 },   // Ramp up to 10 users over 2 minutes
        { duration: '5m', target: 50 },   // Ramp up to 50 users over 5 minutes
        { duration: '10m', target: 100 }, // Ramp up to 100 users over 10 minutes
        { duration: '15m', target: 200 }, // Ramp up to 200 users over 15 minutes
        { duration: '5m', target: 0 },    // Ramp down to 0 users
      ],
    },

    // Stress test - high concurrent load
    stress_test: {
      executor: 'constant-vus',
      vus: 500,
      duration: '10m',
      startTime: '40m', // Start after ramp up test
    },

    // Spike test - sudden load increase
    spike_test: {
      executor: 'ramping-vus',
      startTime: '55m',
      stages: [
        { duration: '30s', target: 1000 }, // Spike to 1000 users quickly
        { duration: '2m', target: 1000 },  // Maintain spike
        { duration: '30s', target: 0 },    // Drop immediately
      ],
    },
  },

  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% of requests under 2s
    http_req_failed: ['rate<0.1'],     // Error rate under 10%
    analysis_response_time: ['p(90)<1500'], // 90% of analysis requests under 1.5s
    analysis_success_rate: ['rate>0.95'],   // 95% success rate for analysis
    engine_response_time: ['p(95)<3000'],   // Engine analysis under 3s
  },
};

// Test data - chess positions for analysis
const testPositions = [
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', // Starting position
  'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', // Italian Game
  'rnbqk2r/ppp2ppp/3bpn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 2 6', // Queen's Gambit
  'r2qkb1r/ppp2ppp/2n1bn2/3pp3/3PP3/2N2N2/PPP2PPP/R1BQKB1R w KQkq d6 0 6', // Scotch Game
  '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', // Endgame position
];

// Authentication token (would be obtained from login in real test)
let authToken = '';

export function setup() {
  // Login and get auth token
  const loginResponse = http.post(`${__ENV.BASE_URL}/api/auth/login`, {
    email: 'loadtest@example.com',
    password: 'loadtest123',
  });

  if (loginResponse.status === 200) {
    authToken = JSON.parse(loginResponse.body).accessToken;
  }

  return { authToken };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.authToken}`,
  };

  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

  // Test 1: Chess position analysis
  testChessAnalysis(baseUrl, headers);

  // Test 2: Game creation and moves
  testGameplay(baseUrl, headers);

  // Test 3: AI coach explanations
  testAICoach(baseUrl, headers);

  // Test 4: Puzzle solving
  testPuzzleSolving(baseUrl, headers);

  // Random delay between requests
  sleep(Math.random() * 3 + 1); // 1-4 seconds
}

function testChessAnalysis(baseUrl, headers) {
  const position = testPositions[Math.floor(Math.random() * testPositions.length)];

  const analysisStart = new Date().getTime();

  const response = http.post(`${baseUrl}/api/analysis/position`, JSON.stringify({
    fen: position,
    depth: 15,
    multiPv: 3,
  }), { headers });

  const analysisEnd = new Date().getTime();
  const duration = analysisEnd - analysisStart;

  analysisResponseTime.add(duration);

  const success = check(response, {
    'analysis status is 200': (r) => r.status === 200,
    'analysis has evaluation': (r) => JSON.parse(r.body).evaluation !== undefined,
    'analysis has best move': (r) => JSON.parse(r.body).bestMove !== undefined,
    'analysis response time < 2s': () => duration < 2000,
  });

  analysisSuccessRate.add(success);
}

function testGameplay(baseUrl, headers) {
  // Create new game
  const gameResponse = http.post(`${baseUrl}/api/games`, JSON.stringify({
    mode: 'analysis',
    timeControl: { initial: 600, increment: 5 },
  }), { headers });

  check(gameResponse, {
    'game creation status is 201': (r) => r.status === 201,
    'game has valid ID': (r) => JSON.parse(r.body).id !== undefined,
  });

  if (gameResponse.status === 201) {
    const gameId = JSON.parse(gameResponse.body).id;

    // Make a move
    const moveResponse = http.post(`${baseUrl}/api/games/${gameId}/moves`, JSON.stringify({
      move: 'e4',
    }), { headers });

    check(moveResponse, {
      'move status is 200': (r) => r.status === 200,
      'move is valid': (r) => JSON.parse(r.body).move.san === 'e4',
    });
  }
}

function testAICoach(baseUrl, headers) {
  const position = testPositions[Math.floor(Math.random() * testPositions.length)];

  const coachStart = new Date().getTime();

  const response = http.post(`${baseUrl}/api/coach/explain-move`, JSON.stringify({
    position: position,
    move: 'e4',
    userLevel: 'intermediate',
  }), { headers });

  const coachEnd = new Date().getTime();
  const duration = coachEnd - coachStart;

  check(response, {
    'coach explanation status is 200': (r) => r.status === 200,
    'coach has explanation': (r) => JSON.parse(r.body).explanation !== undefined,
    'coach response time < 5s': () => duration < 5000,
  });
}

function testPuzzleSolving(baseUrl, headers) {
  // Get daily puzzle
  const puzzleResponse = http.get(`${baseUrl}/api/puzzles/daily`, { headers });

  check(puzzleResponse, {
    'puzzle status is 200': (r) => r.status === 200,
    'puzzle has position': (r) => JSON.parse(r.body).position !== undefined,
    'puzzle has solution': (r) => JSON.parse(r.body).solution !== undefined,
  });

  if (puzzleResponse.status === 200) {
    const puzzle = JSON.parse(puzzleResponse.body);

    // Submit solution
    const solutionResponse = http.post(`${baseUrl}/api/puzzles/${puzzle.id}/solve`, JSON.stringify({
      moves: puzzle.solution.slice(0, 1), // Submit first move of solution
      timeSpent: Math.random() * 30000 + 10000, // 10-40 seconds
    }), { headers });

    check(solutionResponse, {
      'solution status is 200': (r) => r.status === 200,
      'solution has rating': (r) => JSON.parse(r.body).rating !== undefined,
    });
  }
}

// Test concurrent connections for real-time features
export function testWebSocketConnections() {
  // This would test WebSocket connections for live games
  // K6 has limited WebSocket support, so we'll simulate with HTTP polling

  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

  // Simulate checking game state frequently (like WebSocket updates)
  for (let i = 0; i < 10; i++) {
    const response = http.get(`${baseUrl}/api/games/live-updates`, {
      headers: { 'Authorization': `Bearer ${authToken}` },
    });

    check(response, {
      'live updates status is 200': (r) => r.status === 200,
    });

    sleep(0.5); // Check every 500ms
  }
}

// Database load test
export function testDatabaseLoad(baseUrl, headers) {
  // Test concurrent database operations
  const operations = [
    () => http.get(`${baseUrl}/api/users/me/statistics`, { headers }),
    () => http.get(`${baseUrl}/api/games?limit=10`, { headers }),
    () => http.get(`${baseUrl}/api/puzzles/personalized?count=5`, { headers }),
  ];

  const operation = operations[Math.floor(Math.random() * operations.length)];
  const response = operation();

  check(response, {
    'database operation status is 200': (r) => r.status === 200,
    'database response time < 500ms': (r) => r.timings.duration < 500,
  });
}

// Memory and resource usage monitoring
export function handleSummary(data) {
  return {
    'load-test-results.json': JSON.stringify(data, null, 2),
    'load-test-summary.html': generateHTMLReport(data),
  };
}

function generateHTMLReport(data) {
  const template = `
<!DOCTYPE html>
<html>
<head>
    <title>ChessMind AI Load Test Results</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .metric { margin: 10px 0; padding: 10px; background: #f5f5f5; }
        .pass { background: #d4edda; }
        .fail { background: #f8d7da; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f2f2f2; }
    </style>
</head>
<body>
    <h1>ChessMind AI Load Test Results</h1>

    <h2>Test Configuration</h2>
    <ul>
        <li>Maximum Users: ${data.metrics.vus_max.values.value}</li>
        <li>Total Requests: ${data.metrics.http_reqs.values.count}</li>
        <li>Test Duration: ${data.state.testRunDurationMs / 1000}s</li>
    </ul>

    <h2>Performance Metrics</h2>
    <div class="metric ${data.metrics.http_req_duration.values.p95 < 2000 ? 'pass' : 'fail'}">
        <strong>Response Time (95th percentile):</strong> ${data.metrics.http_req_duration.values.p95.toFixed(2)}ms
        <br>Target: < 2000ms
    </div>

    <div class="metric ${data.metrics.http_req_failed.values.rate < 0.1 ? 'pass' : 'fail'}">
        <strong>Error Rate:</strong> ${(data.metrics.http_req_failed.values.rate * 100).toFixed(2)}%
        <br>Target: < 10%
    </div>

    <div class="metric ${data.metrics.analysis_response_time?.values.p90 < 1500 ? 'pass' : 'fail'}">
        <strong>Chess Analysis Response Time (90th percentile):</strong> ${data.metrics.analysis_response_time?.values.p90?.toFixed(2) || 'N/A'}ms
        <br>Target: < 1500ms
    </div>

    <h2>Detailed Metrics</h2>
    <table>
        <tr><th>Metric</th><th>Value</th><th>Target</th><th>Status</th></tr>
        <tr>
            <td>Average Response Time</td>
            <td>${data.metrics.http_req_duration.values.avg.toFixed(2)}ms</td>
            <td>< 1000ms</td>
            <td>${data.metrics.http_req_duration.values.avg < 1000 ? '✅ Pass' : '❌ Fail'}</td>
        </tr>
        <tr>
            <td>Requests per Second</td>
            <td>${data.metrics.http_reqs.values.rate.toFixed(2)}</td>
            <td>> 100 RPS</td>
            <td>${data.metrics.http_reqs.values.rate > 100 ? '✅ Pass' : '❌ Fail'}</td>
        </tr>
        <tr>
            <td>Data Transfer</td>
            <td>${(data.metrics.data_sent.values.count / 1024 / 1024).toFixed(2)} MB sent</td>
            <td>Monitor</td>
            <td>📊 Info</td>
        </tr>
    </table>

    <h2>Test Scenarios Results</h2>
    <ul>
        <li><strong>Ramp Up Test:</strong> Gradually increased load to test scalability</li>
        <li><strong>Stress Test:</strong> High concurrent load to test limits</li>
        <li><strong>Spike Test:</strong> Sudden load increase to test elasticity</li>
    </ul>

    <p><em>Generated at: ${new Date().toISOString()}</em></p>
</body>
</html>
  `;

  return template;
}