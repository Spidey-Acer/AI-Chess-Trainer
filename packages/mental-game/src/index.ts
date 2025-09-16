// Core Systems
export { TiltDetectionEngine } from './tilt-detector/TiltDetectionEngine';
export { EmotionalStateMonitor } from './emotional-monitoring/EmotionalStateMonitor';
export { MentalGameCoach } from './coaching/MentalGameCoach';
export { ResilienceTracker } from './resilience/ResilienceTracker';

// Biometric Integration
export { BiometricStressDetector, BiometricIntegration } from './biometric';

// Training & Development
export { MentalTrainingExercises } from './training/MentalTrainingExercises';
export { TiltPreventionProtocols } from './protocols/TiltPreventionProtocols';
export { MindfulnessEngine } from './mindfulness/MindfulnessEngine';

// Analytics & Reporting
export { PsychologyAnalyticsDashboard } from './analytics/PsychologyAnalyticsDashboard';

// Type Exports
export type {
  TiltLevel,
  TiltTrigger as TiltDetectionTrigger,
  TiltPattern,
  TiltIndicators,
  TiltDetectionResult
} from './tilt-detector/TiltDetectionEngine';

export type {
  EmotionalState,
  EmotionalTrigger,
  EmotionalPattern,
  BiometricData,
  ContextualFactors
} from './emotional-monitoring/EmotionalStateMonitor';

export type {
  CoachingIntervention,
  CoachingStrategy,
  PlayerProfile,
  InterventionResult,
  CoachingSession,
  PersonalityProfile
} from './coaching/MentalGameCoach';

export type {
  ResilienceMetrics,
  ResilienceFactors,
  RecoveryPattern,
  ConfidenceMetrics,
  ResilienceSession,
  ResilienceReport
} from './resilience/ResilienceTracker';

export type {
  BiometricReading,
  StressLevel,
  BiometricDevice,
  BiometricConfig,
  BiometricAlert,
  BiometricSession
} from './biometric';

export type {
  TrainingExercise,
  TrainingSession,
  PersonalizationProfile,
  TrainingInstruction
} from './training/MentalTrainingExercises';

export type {
  TiltTrigger as PreventionTrigger,
  TiltIntervention,
  TiltRecoveryPlan,
  TiltIncident
} from './protocols/TiltPreventionProtocols';

export type {
  MindfulnessSession,
  MindfulnessGuidance,
  MeditationProgram,
  MindfulnessMetrics
} from './mindfulness/MindfulnessEngine';

export type {
  PsychologyMetrics,
  DashboardWidget,
  DashboardLayout,
  PsychologyReport
} from './analytics/PsychologyAnalyticsDashboard';

// Utility Types
export interface MentalGameConfig {
  tiltDetection: {
    enabled: boolean;
    sensitivity: 'low' | 'medium' | 'high';
    realTimeMonitoring: boolean;
  };
  emotionalMonitoring: {
    enabled: boolean;
    biometricIntegration: boolean;
    contextualAnalysis: boolean;
  };
  coaching: {
    enabled: boolean;
    adaptiveResponses: boolean;
    personalizedStrategies: boolean;
  };
  biometrics: {
    enabled: boolean;
    devices: string[];
    privacyLevel: 'minimal' | 'standard' | 'comprehensive';
  };
  training: {
    enabled: boolean;
    exerciseRecommendations: boolean;
    progressTracking: boolean;
  };
  mindfulness: {
    enabled: boolean;
    guidedSessions: boolean;
    programTracking: boolean;
  };
  analytics: {
    enabled: boolean;
    reportGeneration: boolean;
    performanceCorrelation: boolean;
  };
}

export interface MentalGameState {
  userId: string;
  currentTiltLevel: number;
  emotionalState: EmotionalState;
  stressLevel: StressLevel;
  confidenceLevel: number;
  focusLevel: number;
  resilienceScore: number;
  activeInterventions: string[];
  recentAlerts: any[];
  lastUpdated: number;
}

// Factory Functions
export function createMentalGameSystem(config: MentalGameConfig) {
  const systems: any = {};

  if (config.tiltDetection.enabled) {
    systems.tiltDetector = new TiltDetectionEngine({
      sensitivity: config.tiltDetection.sensitivity,
      realTimeMonitoring: config.tiltDetection.realTimeMonitoring
    });
  }

  if (config.emotionalMonitoring.enabled) {
    systems.emotionalMonitor = new EmotionalStateMonitor();
  }

  if (config.coaching.enabled) {
    systems.mentalCoach = new MentalGameCoach();
  }

  if (config.biometrics.enabled) {
    systems.biometricIntegration = new BiometricIntegration({
      enabled: true,
      devices: {
        heartRate: config.biometrics.devices.includes('heart_rate'),
        skinConductance: config.biometrics.devices.includes('skin_conductance'),
        eyeTracking: config.biometrics.devices.includes('eye_tracking'),
        voiceAnalysis: config.biometrics.devices.includes('voice'),
        facialRecognition: config.biometrics.devices.includes('facial'),
        mouseTracking: config.biometrics.devices.includes('mouse')
      },
      sensitivity: 'medium',
      privacy: {
        storeRawData: config.biometrics.privacyLevel === 'comprehensive',
        anonymizeData: config.biometrics.privacyLevel !== 'comprehensive',
        dataRetentionDays: 30
      },
      thresholds: {
        alertLevel: 0.6,
        interventionLevel: 0.75,
        emergencyLevel: 0.9
      }
    });
  }

  if (config.training.enabled) {
    systems.trainingExercises = new MentalTrainingExercises();
  }

  if (config.mindfulness.enabled) {
    systems.mindfulnessEngine = new MindfulnessEngine();
  }

  if (config.analytics.enabled) {
    systems.analyticsDashboard = new PsychologyAnalyticsDashboard();
  }

  return systems;
}

// Default Configuration
export const defaultMentalGameConfig: MentalGameConfig = {
  tiltDetection: {
    enabled: true,
    sensitivity: 'medium',
    realTimeMonitoring: true
  },
  emotionalMonitoring: {
    enabled: true,
    biometricIntegration: false,
    contextualAnalysis: true
  },
  coaching: {
    enabled: true,
    adaptiveResponses: true,
    personalizedStrategies: true
  },
  biometrics: {
    enabled: false,
    devices: ['mouse'],
    privacyLevel: 'standard'
  },
  training: {
    enabled: true,
    exerciseRecommendations: true,
    progressTracking: true
  },
  mindfulness: {
    enabled: true,
    guidedSessions: true,
    programTracking: true
  },
  analytics: {
    enabled: true,
    reportGeneration: true,
    performanceCorrelation: true
  }
};