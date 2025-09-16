import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (process.env.NODE_ENV === 'production' && SENTRY_DSN) {
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: process.env.NODE_ENV,
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      profilesSampleRate: 0.1,

      // Error filtering
      beforeSend(event, hint) {
        // Filter out known non-critical errors
        const error = hint.originalException;

        if (error instanceof Error) {
          // Don't send client-side network errors
          if (error.message.includes('NetworkError') ||
              error.message.includes('fetch')) {
            return null;
          }

          // Don't send chess engine timeout errors (they're expected)
          if (error.message.includes('Chess engine timeout')) {
            return null;
          }
        }

        return event;
      },

      // Performance monitoring
      integrations: [
        new Sentry.BrowserTracing({
          tracingOrigins: [
            'chessmind.ai',
            'api.chessmind.ai',
            /^https:\/\/chessmind\.ai\/api/,
          ],
        }),
        new Sentry.Replay({
          maskAllText: true,
          blockAllMedia: true,
          sampleRate: 0.1,
          errorSampleRate: 1.0,
        }),
      ],

      // Custom tags for chess-specific context
      initialScope: {
        tags: {
          component: 'web-app',
        },
      },
    });
  }
}

// Chess-specific error tracking helpers
export function trackChessError(error: Error, context: {
  userId?: string;
  gameId?: string;
  puzzleId?: string;
  analysisDepth?: number;
  engineVersion?: string;
}) {
  Sentry.withScope((scope) => {
    scope.setTag('error_type', 'chess_related');
    scope.setContext('chess_context', context);

    if (context.userId) {
      scope.setUser({ id: context.userId });
    }

    Sentry.captureException(error);
  });
}

export function trackPerformanceMetric(name: string, value: number, context?: Record<string, any>) {
  Sentry.addBreadcrumb({
    message: `Performance: ${name}`,
    category: 'performance',
    data: { value, ...context },
    level: 'info',
  });
}

// Chess game analysis performance tracking
export function trackAnalysisPerformance(data: {
  gameId: string;
  analysisTime: number;
  engineDepth: number;
  positionCount: number;
  userId?: string;
}) {
  Sentry.withScope((scope) => {
    scope.setTag('metric_type', 'chess_analysis_performance');
    scope.setContext('analysis_metrics', data);

    // Create custom metric for analysis performance
    Sentry.metrics.gauge('chess.analysis.duration', data.analysisTime, {
      tags: {
        depth: data.engineDepth.toString(),
        position_count_range: data.positionCount < 50 ? 'small' :
                             data.positionCount < 100 ? 'medium' : 'large'
      }
    });
  });
}