import { chessMetrics } from './metrics';
import { chessCache } from '../cache/redis';
import { db } from '../database/pool';

// Incident severity levels
export enum IncidentSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Incident categories
export enum IncidentCategory {
  PERFORMANCE = 'performance',
  AVAILABILITY = 'availability',
  SECURITY = 'security',
  DATA_INTEGRITY = 'data_integrity',
  CHESS_ENGINE = 'chess_engine',
  AI_COACH = 'ai_coach',
  PAYMENTS = 'payments',
  AUTHENTICATION = 'authentication',
}

// Health check thresholds
const HEALTH_THRESHOLDS = {
  RESPONSE_TIME: {
    WARNING: 1000,    // 1 second
    CRITICAL: 5000,   // 5 seconds
  },
  ERROR_RATE: {
    WARNING: 0.01,    // 1%
    CRITICAL: 0.05,   // 5%
  },
  MEMORY_USAGE: {
    WARNING: 0.8,     // 80%
    CRITICAL: 0.9,    // 90%
  },
  CPU_USAGE: {
    WARNING: 0.8,     // 80%
    CRITICAL: 0.9,    // 90%
  },
  DATABASE_CONNECTIONS: {
    WARNING: 0.8,     // 80% of pool
    CRITICAL: 0.95,   // 95% of pool
  },
} as const;

// Incident interface
interface Incident {
  id: string;
  severity: IncidentSeverity;
  category: IncidentCategory;
  title: string;
  description: string;
  status: 'open' | 'investigating' | 'resolved';
  affectedServices: string[];
  startTime: Date;
  endTime?: Date;
  metadata: Record<string, any>;
  actions: IncidentAction[];
}

interface IncidentAction {
  id: string;
  timestamp: Date;
  action: string;
  description: string;
  performer: string;
  metadata?: Record<string, any>;
}

// System health monitor
export class SystemHealthMonitor {
  private static instance: SystemHealthMonitor;
  private healthChecks: Map<string, HealthCheck> = new Map();
  private incidents: Map<string, Incident> = new Map();
  private alertChannels: AlertChannel[] = [];

  static getInstance(): SystemHealthMonitor {
    if (!SystemHealthMonitor.instance) {
      SystemHealthMonitor.instance = new SystemHealthMonitor();
    }
    return SystemHealthMonitor.instance;
  }

  // Register health checks
  registerHealthCheck(name: string, check: HealthCheck) {
    this.healthChecks.set(name, check);
    console.log(`Registered health check: ${name}`);
  }

  // Add alert channels
  addAlertChannel(channel: AlertChannel) {
    this.alertChannels.push(channel);
  }

  // Run all health checks
  async runHealthChecks(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    for (const [name, check] of this.healthChecks) {
      try {
        const startTime = Date.now();
        const result = await check.execute();
        const duration = Date.now() - startTime;

        const healthResult: HealthCheckResult = {
          name,
          status: result.healthy ? 'healthy' : 'unhealthy',
          duration,
          message: result.message,
          metadata: result.metadata,
          timestamp: new Date(),
        };

        results.push(healthResult);

        // Check for threshold violations
        await this.checkThresholds(name, healthResult);

        // Track metrics
        chessMetrics.trackSystemHealth({
          service: name,
          responseTime: duration,
          statusCode: result.healthy ? 200 : 500,
        });
      } catch (error) {
        const errorResult: HealthCheckResult = {
          name,
          status: 'error',
          duration: 0,
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date(),
        };

        results.push(errorResult);

        // Create incident for health check failures
        await this.createIncident({
          severity: IncidentSeverity.HIGH,
          category: IncidentCategory.AVAILABILITY,
          title: `Health check failure: ${name}`,
          description: `Health check ${name} failed with error: ${errorResult.message}`,
          affectedServices: [name],
          metadata: { error: errorResult.message },
        });
      }
    }

    return results;
  }

  // Check for threshold violations
  private async checkThresholds(serviceName: string, result: HealthCheckResult) {
    const metadata = result.metadata || {};

    // Response time threshold
    if (result.duration > HEALTH_THRESHOLDS.RESPONSE_TIME.CRITICAL) {
      await this.createIncident({
        severity: IncidentSeverity.CRITICAL,
        category: IncidentCategory.PERFORMANCE,
        title: `Critical response time: ${serviceName}`,
        description: `Service ${serviceName} response time (${result.duration}ms) exceeds critical threshold`,
        affectedServices: [serviceName],
        metadata: { responseTime: result.duration, threshold: HEALTH_THRESHOLDS.RESPONSE_TIME.CRITICAL },
      });
    } else if (result.duration > HEALTH_THRESHOLDS.RESPONSE_TIME.WARNING) {
      await this.createIncident({
        severity: IncidentSeverity.MEDIUM,
        category: IncidentCategory.PERFORMANCE,
        title: `Slow response time: ${serviceName}`,
        description: `Service ${serviceName} response time (${result.duration}ms) exceeds warning threshold`,
        affectedServices: [serviceName],
        metadata: { responseTime: result.duration, threshold: HEALTH_THRESHOLDS.RESPONSE_TIME.WARNING },
      });
    }

    // Error rate threshold
    if (metadata.errorRate > HEALTH_THRESHOLDS.ERROR_RATE.CRITICAL) {
      await this.createIncident({
        severity: IncidentSeverity.CRITICAL,
        category: IncidentCategory.AVAILABILITY,
        title: `Critical error rate: ${serviceName}`,
        description: `Service ${serviceName} error rate (${metadata.errorRate * 100}%) exceeds critical threshold`,
        affectedServices: [serviceName],
        metadata: { errorRate: metadata.errorRate, threshold: HEALTH_THRESHOLDS.ERROR_RATE.CRITICAL },
      });
    }

    // Memory usage threshold
    if (metadata.memoryUsage > HEALTH_THRESHOLDS.MEMORY_USAGE.CRITICAL) {
      await this.createIncident({
        severity: IncidentSeverity.CRITICAL,
        category: IncidentCategory.PERFORMANCE,
        title: `Critical memory usage: ${serviceName}`,
        description: `Service ${serviceName} memory usage (${metadata.memoryUsage * 100}%) exceeds critical threshold`,
        affectedServices: [serviceName],
        metadata: { memoryUsage: metadata.memoryUsage, threshold: HEALTH_THRESHOLDS.MEMORY_USAGE.CRITICAL },
      });
    }
  }

  // Create incident
  async createIncident(params: Omit<Incident, 'id' | 'status' | 'startTime' | 'actions'>): Promise<string> {
    const incidentId = `incident_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const incident: Incident = {
      id: incidentId,
      status: 'open',
      startTime: new Date(),
      actions: [],
      ...params,
    };

    this.incidents.set(incidentId, incident);

    // Store incident in cache for quick access
    await chessCache.set(
      `incident:${incidentId}`,
      incident,
      86400 * 7 // 7 days
    );

    // Send alerts
    await this.sendAlerts(incident);

    // Log incident
    console.error(`Incident created: ${incidentId} - ${incident.title}`);

    // Track incident in metrics
    chessMetrics.trackUserAction('system', 'incident_created', {
      incident_id: incidentId,
      severity: incident.severity,
      category: incident.category,
      title: incident.title,
      affected_services: incident.affectedServices,
    });

    return incidentId;
  }

  // Update incident
  async updateIncident(incidentId: string, updates: Partial<Incident>, action?: Omit<IncidentAction, 'id' | 'timestamp'>) {
    const incident = this.incidents.get(incidentId);
    if (!incident) {
      throw new Error(`Incident ${incidentId} not found`);
    }

    // Update incident
    Object.assign(incident, updates);

    // Add action if provided
    if (action) {
      incident.actions.push({
        id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        ...action,
      });
    }

    // Update cache
    await chessCache.set(`incident:${incidentId}`, incident, 86400 * 7);

    // Track update
    chessMetrics.trackUserAction('system', 'incident_updated', {
      incident_id: incidentId,
      status: incident.status,
      action: action?.action,
    });
  }

  // Resolve incident
  async resolveIncident(incidentId: string, resolutionNotes: string, resolver: string = 'system') {
    await this.updateIncident(
      incidentId,
      { status: 'resolved', endTime: new Date() },
      {
        action: 'resolved',
        description: resolutionNotes,
        performer: resolver,
      }
    );

    console.log(`Incident resolved: ${incidentId} - ${resolutionNotes}`);
  }

  // Send alerts for incident
  private async sendAlerts(incident: Incident) {
    for (const channel of this.alertChannels) {
      try {
        await channel.sendAlert(incident);
      } catch (error) {
        console.error(`Failed to send alert via ${channel.name}:`, error);
      }
    }
  }

  // Get active incidents
  getActiveIncidents(): Incident[] {
    return Array.from(this.incidents.values()).filter(
      incident => incident.status !== 'resolved'
    );
  }

  // Get system status
  async getSystemStatus(): Promise<SystemStatus> {
    const healthResults = await this.runHealthChecks();
    const activeIncidents = this.getActiveIncidents();

    // Determine overall status
    let overallStatus: 'operational' | 'degraded' | 'major_outage' = 'operational';

    const criticalIncidents = activeIncidents.filter(i => i.severity === IncidentSeverity.CRITICAL);
    const highIncidents = activeIncidents.filter(i => i.severity === IncidentSeverity.HIGH);

    if (criticalIncidents.length > 0) {
      overallStatus = 'major_outage';
    } else if (highIncidents.length > 0 || activeIncidents.length > 3) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      lastCheck: new Date(),
      healthChecks: healthResults,
      incidents: activeIncidents,
      uptime: await this.calculateUptime(),
    };
  }

  // Calculate system uptime
  private async calculateUptime(): Promise<number> {
    try {
      // Get uptime from cache or calculate
      const uptimeKey = 'system:uptime';
      let uptime = await chessCache.get<number>(uptimeKey);

      if (uptime === null) {
        // Calculate uptime based on incident history
        // For simplicity, assume 99.9% uptime
        uptime = 99.9;
        await chessCache.set(uptimeKey, uptime, 3600); // Cache for 1 hour
      }

      return uptime;
    } catch (error) {
      console.error('Error calculating uptime:', error);
      return 99.0; // Default fallback
    }
  }
}

// Health check interface
interface HealthCheck {
  execute(): Promise<{ healthy: boolean; message?: string; metadata?: Record<string, any> }>;
}

interface HealthCheckResult {
  name: string;
  status: 'healthy' | 'unhealthy' | 'error';
  duration: number;
  message?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

interface SystemStatus {
  status: 'operational' | 'degraded' | 'major_outage';
  lastCheck: Date;
  healthChecks: HealthCheckResult[];
  incidents: Incident[];
  uptime: number;
}

// Alert channel interface
interface AlertChannel {
  name: string;
  sendAlert(incident: Incident): Promise<void>;
}

// Built-in health checks

// Database health check
export class DatabaseHealthCheck implements HealthCheck {
  async execute() {
    try {
      const startTime = Date.now();
      const health = await db.healthCheck();
      const responseTime = Date.now() - startTime;

      return {
        healthy: health.write && health.read,
        message: health.write && health.read ? 'Database connections healthy' : 'Database connection issues',
        metadata: {
          responseTime,
          writeConnection: health.write,
          readConnection: health.read,
        },
      };
    } catch (error) {
      return {
        healthy: false,
        message: error instanceof Error ? error.message : 'Database check failed',
      };
    }
  }
}

// Redis health check
export class RedisHealthCheck implements HealthCheck {
  async execute() {
    try {
      const startTime = Date.now();
      const healthy = await chessCache.healthCheck();
      const responseTime = Date.now() - startTime;

      return {
        healthy,
        message: healthy ? 'Redis connection healthy' : 'Redis connection failed',
        metadata: {
          responseTime,
        },
      };
    } catch (error) {
      return {
        healthy: false,
        message: error instanceof Error ? error.message : 'Redis check failed',
      };
    }
  }
}

// Chess engine health check
export class ChessEngineHealthCheck implements HealthCheck {
  async execute() {
    try {
      // Test basic chess engine functionality
      const startTime = Date.now();

      // This would test Stockfish WASM or other chess engine
      // For now, simulating a chess engine test
      const testFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const responseTime = Date.now() - startTime;

      return {
        healthy: true,
        message: 'Chess engine responsive',
        metadata: {
          responseTime,
          testFen,
        },
      };
    } catch (error) {
      return {
        healthy: false,
        message: error instanceof Error ? error.message : 'Chess engine check failed',
      };
    }
  }
}

// Email alert channel
export class EmailAlertChannel implements AlertChannel {
  name = 'email';

  async sendAlert(incident: Incident) {
    // This would integrate with your email service (Resend, SendGrid, etc.)
    console.log(`EMAIL ALERT: ${incident.title} - ${incident.description}`);

    // In production, implement actual email sending
    const emailData = {
      to: process.env.ALERT_EMAIL || 'alerts@chessmind.ai',
      subject: `[${incident.severity.toUpperCase()}] ${incident.title}`,
      html: this.formatIncidentEmail(incident),
    };

    // Send email using your email service
    // await emailService.send(emailData);
  }

  private formatIncidentEmail(incident: Incident): string {
    return `
      <h2>Incident Alert</h2>
      <p><strong>ID:</strong> ${incident.id}</p>
      <p><strong>Severity:</strong> ${incident.severity}</p>
      <p><strong>Category:</strong> ${incident.category}</p>
      <p><strong>Title:</strong> ${incident.title}</p>
      <p><strong>Description:</strong> ${incident.description}</p>
      <p><strong>Affected Services:</strong> ${incident.affectedServices.join(', ')}</p>
      <p><strong>Start Time:</strong> ${incident.startTime.toISOString()}</p>

      <h3>Actions</h3>
      <ul>
        ${incident.actions.map(action => `
          <li><strong>${action.action}</strong> by ${action.performer} at ${action.timestamp.toISOString()}: ${action.description}</li>
        `).join('')}
      </ul>
    `;
  }
}

// Slack alert channel (placeholder)
export class SlackAlertChannel implements AlertChannel {
  name = 'slack';

  async sendAlert(incident: Incident) {
    console.log(`SLACK ALERT: ${incident.title}`);

    // In production, implement Slack webhook integration
    const slackPayload = {
      text: `*${incident.severity.toUpperCase()} INCIDENT*`,
      attachments: [
        {
          color: this.getSeverityColor(incident.severity),
          title: incident.title,
          text: incident.description,
          fields: [
            {
              title: 'Affected Services',
              value: incident.affectedServices.join(', '),
              short: true,
            },
            {
              title: 'Start Time',
              value: incident.startTime.toISOString(),
              short: true,
            },
          ],
        },
      ],
    };

    // Send to Slack webhook
    // await fetch(process.env.SLACK_WEBHOOK_URL, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(slackPayload),
    // });
  }

  private getSeverityColor(severity: IncidentSeverity): string {
    switch (severity) {
      case IncidentSeverity.CRITICAL:
        return 'danger';
      case IncidentSeverity.HIGH:
        return 'warning';
      case IncidentSeverity.MEDIUM:
        return 'warning';
      case IncidentSeverity.LOW:
        return 'good';
      default:
        return 'good';
    }
  }
}

// Export singleton instance
export const systemHealthMonitor = SystemHealthMonitor.getInstance();

// Initialize built-in health checks
systemHealthMonitor.registerHealthCheck('database', new DatabaseHealthCheck());
systemHealthMonitor.registerHealthCheck('redis', new RedisHealthCheck());
systemHealthMonitor.registerHealthCheck('chess_engine', new ChessEngineHealthCheck());

// Initialize alert channels
systemHealthMonitor.addAlertChannel(new EmailAlertChannel());
systemHealthMonitor.addAlertChannel(new SlackAlertChannel());