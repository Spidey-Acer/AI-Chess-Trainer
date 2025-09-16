import { EventEmitter } from 'events';
import { BiometricStressDetector, BiometricReading, StressLevel } from './BiometricStressDetector';

export interface BiometricConfig {
  enabled: boolean;
  devices: {
    heartRate: boolean;
    skinConductance: boolean;
    eyeTracking: boolean;
    voiceAnalysis: boolean;
    facialRecognition: boolean;
    mouseTracking: boolean;
  };
  sensitivity: 'low' | 'medium' | 'high';
  privacy: {
    storeRawData: boolean;
    anonymizeData: boolean;
    dataRetentionDays: number;
  };
  thresholds: {
    alertLevel: number;
    interventionLevel: number;
    emergencyLevel: number;
  };
}

export interface BiometricAlert {
  id: string;
  timestamp: number;
  level: 'mild' | 'moderate' | 'severe' | 'critical';
  type: 'stress' | 'fatigue' | 'tilt' | 'anxiety' | 'focus_loss';
  confidence: number;
  triggers: string[];
  recommendation: string;
  biometricData: {
    heartRate?: number;
    stressLevel: StressLevel;
    contextualFactors: string[];
  };
}

export interface BiometricSession {
  id: string;
  startTime: number;
  endTime?: number;
  averageStress: StressLevel;
  peakStress: StressLevel;
  alerts: BiometricAlert[];
  gameEvents: {
    timestamp: number;
    event: string;
    stressResponse: StressLevel;
  }[];
  trends: {
    stressOverTime: { timestamp: number; value: number }[];
    heartRateOverTime: { timestamp: number; value: number }[];
    recoveryTime: number;
    adaptationRate: number;
  };
}

export class BiometricIntegration extends EventEmitter {
  private detector: BiometricStressDetector;
  private config: BiometricConfig;
  private currentSession?: BiometricSession;
  private alertHistory: BiometricAlert[] = [];
  private readonly maxAlertHistory = 1000;

  constructor(config: BiometricConfig) {
    super();
    this.config = config;
    this.detector = new BiometricStressDetector();
    this.setupDetectorListeners();
  }

  private setupDetectorListeners() {
    this.detector.on('biometricReading', ({ reading, stressLevel }) => {
      this.handleBiometricReading(reading, stressLevel);
    });

    this.detector.on('deviceConnected', (device) => {
      this.emit('deviceConnected', device);
    });

    this.detector.on('deviceDisconnected', (device) => {
      this.emit('deviceDisconnected', device);
    });

    this.detector.on('monitoringStarted', () => {
      this.emit('monitoringStarted');
    });

    this.detector.on('monitoringStopped', () => {
      this.emit('monitoringStopped');
    });
  }

  async initialize(): Promise<void> {
    if (!this.config.enabled) return;

    try {
      await this.detector.startMonitoring();
      this.emit('initialized');
    } catch (error) {
      this.emit('error', new Error(`Failed to initialize biometric monitoring: ${error}`));
      throw error;
    }
  }

  startSession(gameId?: string): string {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    this.currentSession = {
      id: sessionId,
      startTime: Date.now(),
      averageStress: {
        overall: 0,
        physiological: 0,
        behavioral: 0,
        cognitive: 0,
        confidence: 0,
        reliability: 0
      },
      peakStress: {
        overall: 0,
        physiological: 0,
        behavioral: 0,
        cognitive: 0,
        confidence: 0,
        reliability: 0
      },
      alerts: [],
      gameEvents: [],
      trends: {
        stressOverTime: [],
        heartRateOverTime: [],
        recoveryTime: 0,
        adaptationRate: 0
      }
    };

    this.emit('sessionStarted', { sessionId, gameId });
    return sessionId;
  }

  endSession(): BiometricSession | null {
    if (!this.currentSession) return null;

    this.currentSession.endTime = Date.now();
    this.finalizeSessionMetrics();

    const completedSession = { ...this.currentSession };
    this.currentSession = undefined;

    this.emit('sessionEnded', completedSession);
    return completedSession;
  }

  private finalizeSessionMetrics() {
    if (!this.currentSession) return;

    const stressReadings = this.currentSession.trends.stressOverTime;
    if (stressReadings.length > 0) {
      const averageStress = stressReadings.reduce((sum, reading) => sum + reading.value, 0) / stressReadings.length;
      this.currentSession.averageStress.overall = averageStress;

      const peakStress = Math.max(...stressReadings.map(r => r.value));
      this.currentSession.peakStress.overall = peakStress;
    }

    this.currentSession.trends.recoveryTime = this.calculateRecoveryTime();
    this.currentSession.trends.adaptationRate = this.calculateAdaptationRate();
  }

  private calculateRecoveryTime(): number {
    if (!this.currentSession) return 0;

    const stressReadings = this.currentSession.trends.stressOverTime;
    if (stressReadings.length < 10) return 0;

    let highStressStart = -1;
    let recoveryTime = 0;
    const threshold = this.config.thresholds.alertLevel;

    for (let i = 0; i < stressReadings.length; i++) {
      const reading = stressReadings[i];

      if (reading.value >= threshold && highStressStart === -1) {
        highStressStart = reading.timestamp;
      } else if (reading.value < threshold && highStressStart !== -1) {
        recoveryTime += reading.timestamp - highStressStart;
        highStressStart = -1;
      }
    }

    return recoveryTime;
  }

  private calculateAdaptationRate(): number {
    if (!this.currentSession) return 0;

    const stressReadings = this.currentSession.trends.stressOverTime;
    if (stressReadings.length < 20) return 0;

    const firstHalf = stressReadings.slice(0, Math.floor(stressReadings.length / 2));
    const secondHalf = stressReadings.slice(Math.floor(stressReadings.length / 2));

    const firstHalfAvg = firstHalf.reduce((sum, r) => sum + r.value, 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, r) => sum + r.value, 0) / secondHalf.length;

    return Math.max(0, (firstHalfAvg - secondHalfAvg) / firstHalfAvg);
  }

  private handleBiometricReading(reading: BiometricReading, stressLevel: StressLevel) {
    if (!this.config.enabled) return;

    this.updateSessionData(reading, stressLevel);
    this.checkForAlerts(reading, stressLevel);
    this.emit('biometricUpdate', { reading, stressLevel });
  }

  private updateSessionData(reading: BiometricReading, stressLevel: StressLevel) {
    if (!this.currentSession) return;

    this.currentSession.trends.stressOverTime.push({
      timestamp: reading.timestamp,
      value: stressLevel.overall
    });

    if (reading.heartRate) {
      this.currentSession.trends.heartRateOverTime.push({
        timestamp: reading.timestamp,
        value: reading.heartRate
      });
    }

    if (stressLevel.overall > this.currentSession.peakStress.overall) {
      this.currentSession.peakStress = { ...stressLevel };
    }

    const maxDataPoints = 300;
    if (this.currentSession.trends.stressOverTime.length > maxDataPoints) {
      this.currentSession.trends.stressOverTime =
        this.currentSession.trends.stressOverTime.slice(-maxDataPoints);
    }
  }

  private checkForAlerts(reading: BiometricReading, stressLevel: StressLevel) {
    const alerts = this.generateAlerts(reading, stressLevel);

    for (const alert of alerts) {
      this.addAlert(alert);
    }
  }

  private generateAlerts(reading: BiometricReading, stressLevel: StressLevel): BiometricAlert[] {
    const alerts: BiometricAlert[] = [];
    const now = reading.timestamp;

    if (stressLevel.overall >= this.config.thresholds.emergencyLevel) {
      alerts.push({
        id: `alert_${now}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: now,
        level: 'critical',
        type: 'stress',
        confidence: stressLevel.confidence,
        triggers: this.identifyStressTriggers(reading, stressLevel),
        recommendation: 'Immediate break recommended. Consider stopping the session.',
        biometricData: {
          heartRate: reading.heartRate,
          stressLevel,
          contextualFactors: this.getContextualFactors()
        }
      });
    } else if (stressLevel.overall >= this.config.thresholds.interventionLevel) {
      alerts.push({
        id: `alert_${now}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: now,
        level: 'severe',
        type: this.classifyStressType(reading, stressLevel),
        confidence: stressLevel.confidence,
        triggers: this.identifyStressTriggers(reading, stressLevel),
        recommendation: this.generateRecommendation(reading, stressLevel),
        biometricData: {
          heartRate: reading.heartRate,
          stressLevel,
          contextualFactors: this.getContextualFactors()
        }
      });
    } else if (stressLevel.overall >= this.config.thresholds.alertLevel) {
      alerts.push({
        id: `alert_${now}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: now,
        level: 'moderate',
        type: this.classifyStressType(reading, stressLevel),
        confidence: stressLevel.confidence,
        triggers: this.identifyStressTriggers(reading, stressLevel),
        recommendation: this.generateRecommendation(reading, stressLevel),
        biometricData: {
          heartRate: reading.heartRate,
          stressLevel,
          contextualFactors: this.getContextualFactors()
        }
      });
    }

    if (this.detectFatigue(reading)) {
      alerts.push({
        id: `fatigue_${now}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: now,
        level: 'moderate',
        type: 'fatigue',
        confidence: 0.8,
        triggers: ['sustained_session', 'declining_performance'],
        recommendation: 'Consider taking a short break to maintain peak performance.',
        biometricData: {
          heartRate: reading.heartRate,
          stressLevel,
          contextualFactors: this.getContextualFactors()
        }
      });
    }

    return alerts;
  }

  private identifyStressTriggers(reading: BiometricReading, stressLevel: StressLevel): string[] {
    const triggers: string[] = [];

    if (stressLevel.physiological > 0.7) {
      triggers.push('high_physiological_stress');
    }

    if (stressLevel.behavioral > 0.7) {
      triggers.push('behavioral_indicators');
    }

    if (stressLevel.cognitive > 0.7) {
      triggers.push('cognitive_overload');
    }

    if (reading.heartRate && reading.heartRate > 100) {
      triggers.push('elevated_heart_rate');
    }

    if (reading.mouseMovement && reading.mouseMovement.jitter > 20) {
      triggers.push('motor_agitation');
    }

    if (reading.voiceMetrics && reading.voiceMetrics.voiceStress > 0.6) {
      triggers.push('voice_stress');
    }

    return triggers;
  }

  private classifyStressType(reading: BiometricReading, stressLevel: StressLevel): BiometricAlert['type'] {
    if (stressLevel.cognitive > stressLevel.physiological && stressLevel.cognitive > stressLevel.behavioral) {
      return 'focus_loss';
    }

    if (stressLevel.behavioral > 0.8) {
      return 'tilt';
    }

    if (reading.facialExpression) {
      const anxietyScore = reading.facialExpression.emotions.fear + reading.facialExpression.emotions.sadness;
      if (anxietyScore > 0.6) {
        return 'anxiety';
      }
    }

    return 'stress';
  }

  private generateRecommendation(reading: BiometricReading, stressLevel: StressLevel): string {
    const recommendations = [];

    if (stressLevel.physiological > 0.6) {
      recommendations.push('Take deep breaths and focus on relaxing your body');
    }

    if (stressLevel.behavioral > 0.6) {
      recommendations.push('Slow down your movements and decision-making process');
    }

    if (stressLevel.cognitive > 0.6) {
      recommendations.push('Simplify your analysis and focus on key patterns');
    }

    if (reading.heartRate && reading.heartRate > 90) {
      recommendations.push('Consider a brief pause to lower your heart rate');
    }

    if (recommendations.length === 0) {
      recommendations.push('Monitor your stress levels and maintain awareness');
    }

    return recommendations[0];
  }

  private detectFatigue(reading: BiometricReading): boolean {
    if (!this.currentSession) return false;

    const sessionDuration = reading.timestamp - this.currentSession.startTime;
    const twoHours = 2 * 60 * 60 * 1000;

    if (sessionDuration > twoHours) {
      return true;
    }

    if (reading.eyeTracking) {
      const blinkRate = reading.eyeTracking.blinkRate;
      if (blinkRate > 30) {
        return true;
      }
    }

    const recentStress = this.currentSession.trends.stressOverTime.slice(-10);
    if (recentStress.length >= 10) {
      const trend = this.calculateTrend(recentStress.map(r => r.value));
      if (trend > 0.1) {
        return true;
      }
    }

    return false;
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;

    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += values[i];
      sumXY += i * values[i];
      sumXX += i * i;
    }

    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  }

  private getContextualFactors(): string[] {
    const factors: string[] = [];

    if (this.currentSession) {
      const sessionDuration = Date.now() - this.currentSession.startTime;
      const minutes = Math.floor(sessionDuration / 60000);

      if (minutes < 15) {
        factors.push('early_session');
      } else if (minutes > 120) {
        factors.push('extended_session');
      }

      if (this.currentSession.alerts.length > 5) {
        factors.push('multiple_alerts');
      }
    }

    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      factors.push('late_hours');
    }

    return factors;
  }

  private addAlert(alert: BiometricAlert) {
    if (this.currentSession) {
      this.currentSession.alerts.push(alert);
    }

    this.alertHistory.push(alert);

    if (this.alertHistory.length > this.maxAlertHistory) {
      this.alertHistory = this.alertHistory.slice(-this.maxAlertHistory);
    }

    this.emit('alert', alert);
  }

  recordGameEvent(event: string): void {
    if (!this.currentSession) return;

    const currentStress = this.detector.getCurrentStressLevel();
    if (!currentStress) return;

    this.currentSession.gameEvents.push({
      timestamp: Date.now(),
      event,
      stressResponse: currentStress
    });

    this.emit('gameEvent', { event, stressResponse: currentStress });
  }

  getCurrentStressLevel(): StressLevel | null {
    return this.detector.getCurrentStressLevel();
  }

  getSessionSummary(): BiometricSession | null {
    return this.currentSession ? { ...this.currentSession } : null;
  }

  getRecentAlerts(count = 10): BiometricAlert[] {
    return this.alertHistory.slice(-count);
  }

  getStressHistory(duration = 300000): { timestamp: number; stress: StressLevel }[] {
    return this.detector.getStressHistory(duration);
  }

  updateConfig(newConfig: Partial<BiometricConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configUpdated', this.config);
  }

  getConfig(): BiometricConfig {
    return { ...this.config };
  }

  isMonitoring(): boolean {
    return this.detector.isDeviceConnected('mouse_tracker') ||
           this.detector.getDevices().some(device => device.connected);
  }

  async calibrate(): Promise<void> {
    await this.detector.calibrateAll();
    this.emit('calibrationComplete');
  }

  getConnectedDevices() {
    return this.detector.getDevices().filter(device => device.connected);
  }

  shutdown(): void {
    this.detector.stopMonitoring();
    if (this.currentSession) {
      this.endSession();
    }
    this.emit('shutdown');
  }
}