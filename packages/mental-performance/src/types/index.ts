export interface EmotionalState {
  type: 'confident' | 'anxious' | 'frustrated' | 'fatigued' | 'flow' | 'neutral'
  intensity: number // 0-1 scale
  confidence: number // How confident we are in this assessment
  timestamp: Date
  triggers: string[] // What caused this state
  physiologicalMarkers?: {
    heartRateVariability?: number
    reactionTime?: number
    clickPattern?: 'normal' | 'aggressive' | 'hesitant'
  }
}

export interface TiltDetectionMetrics {
  ratingChange: {
    points: number
    timeframe: number // minutes
    gamesPlayed: number
  }
  moveTimeVariance: {
    baseline: number
    current: number
    deviationFactor: number
  }
  mistakePatterns: {
    blundersInSession: number
    timesSinceLastBlunder: number[]
    errorTypes: string[]
  }
  sessionBehavior: {
    averageSessionLength: number
    currentSessionLength: number
    prematureExits: number
    gameAbandonmentRate: number
  }
  interactionPatterns: {
    clickFrequency: number
    moveConfirmationTime: number
    menuNavigationSpeed: number
    undoRequests: number
  }
}

export interface PsychologicalProfile {
  userId: string
  emotionalPatterns: {
    dominantStates: EmotionalState['type'][]
    triggers: Record<string, number> // trigger -> frequency
    recoveryTime: Record<EmotionalState['type'], number> // state -> minutes to recover
  }
  performanceCorrelations: {
    optimalEmotionalState: EmotionalState['type']
    timeOfDayPerformance: Record<number, number> // hour -> performance multiplier
    sessionLengthOptimal: number // minutes
    breakFrequencyOptimal: number // minutes between breaks
  }
  riskFactors: {
    tiltSusceptibility: number // 0-1
    burnoutRisk: number // 0-1
    anxietyThreshold: number // 0-1
    frustrationTolerance: number // 0-1
  }
  interventionHistory: {
    techniquesUsed: string[]
    effectiveness: Record<string, number> // technique -> effectiveness rating
    compliance: number // 0-1, how often they follow recommendations
  }
  personalizedProtocols: {
    preGameRoutine: string[]
    inGameSupport: string[]
    postGameRecovery: string[]
    emergencyInterventions: string[]
  }
}

export interface InterventionProtocol {
  id: string
  name: string
  type: 'cognitive' | 'physiological' | 'mindfulness' | 'behavioral' | 'environmental'
  targetStates: EmotionalState['type'][]
  evidence: {
    researchBasis: string[]
    effectivenessRating: number // 0-1
    populationStudied: string[]
  }
  instructions: {
    title: string
    description: string
    steps: string[]
    duration: number // minutes
    frequency: string
  }
  contraindications: string[]
  adaptations: Record<string, any> // Personalizations based on user characteristics
}

export interface PerformanceMetrics {
  userId: string
  timestamp: Date
  gameContext: {
    gameType: 'blitz' | 'rapid' | 'classical' | 'bullet'
    timeControl: string
    opponent: {
      rating: number
      ratingDifference: number
    }
    gamePhase: 'opening' | 'middlegame' | 'endgame'
  }
  psychologicalMetrics: {
    emotionalState: EmotionalState
    cognitiveLoad: number // 0-1
    confidence: number // 0-1
    focus: number // 0-1
    arousal: number // 0-1 (low = calm, high = excited)
  }
  performanceIndicators: {
    decisionQuality: number // 0-1
    timeManagement: number // 0-1
    consistency: number // 0-1
    resilience: number // 0-1 (recovery from mistakes)
  }
  physiologicalData?: {
    heartRate?: number
    heartRateVariability?: number
    skinConductance?: number
    eyeTracking?: {
      fixationDuration: number
      scanPathLength: number
      pupilDilation: number
    }
  }
}

export interface MentalTrainingSession {
  sessionId: string
  userId: string
  startTime: Date
  endTime?: Date
  sessionType: 'assessment' | 'intervention' | 'practice' | 'recovery'
  protocols: InterventionProtocol[]
  objectives: string[]
  progress: {
    preSessionState: EmotionalState
    postSessionState?: EmotionalState
    interventionsCompleted: number
    interventionsSkipped: number
    userFeedback?: {
      effectiveness: number // 1-5
      difficulty: number // 1-5
      enjoyment: number // 1-5
      comments: string
    }
  }
  outcomes: {
    stateImprovement: number // -1 to 1
    skillsLearned: string[]
    nextRecommendations: string[]
  }
}

export interface FlowStateIndicators {
  challenge: number // 0-1, perceived difficulty
  skill: number // 0-1, perceived competence
  engagement: number // 0-1, level of involvement
  focus: number // 0-1, concentration level
  intrinsicMotivation: number // 0-1, enjoyment/interest
  timeDistortion: number // 0-1, loss of time awareness
  selfConsciousness: number // 0-1 (inverted - lower is better)
  clarity: number // 0-1, clear goals and feedback
}

export interface MentalSkillAssessment {
  userId: string
  assessmentDate: Date
  skillDomains: {
    emotionalRegulation: {
      score: number // 0-100
      subSkills: {
        stressManagement: number
        frustrationTolerance: number
        anxietyControl: number
        confidenceStability: number
      }
    }
    attention: {
      score: number // 0-100
      subSkills: {
        concentration: number
        focusConsistency: number
        distractionResistance: number
        mentalStamina: number
      }
    }
    motivation: {
      score: number // 0-100
      subSkills: {
        intrinsicDrive: number
        goalCommitment: number
        resilience: number
        growthMindset: number
      }
    }
    cognition: {
      score: number // 0-100
      subSkills: {
        decisionMaking: number
        problemSolving: number
        mentalFlexibility: number
        workingMemory: number
      }
    }
  }
  recommendedTraining: string[]
  riskAreas: string[]
  strengths: string[]
}

export interface TiltEvent {
  eventId: string
  userId: string
  timestamp: Date
  severity: 'mild' | 'moderate' | 'severe' | 'extreme'
  triggers: {
    primary: string
    secondary: string[]
    context: Record<string, any>
  }
  symptoms: {
    emotional: string[]
    behavioral: string[]
    cognitive: string[]
    physiological: string[]
  }
  impact: {
    ratingLoss: number
    gamesAffected: number
    recoveryTime: number // minutes
    followUpIncidents: number
  }
  interventions: {
    triggered: string[]
    completed: string[]
    effectiveness: Record<string, number>
  }
  resolution: {
    naturalRecovery: boolean
    interventionAssisted: boolean
    timeToResolution: number // minutes
    preventionOpportunities: string[]
  }
}

export interface MoodTracking {
  userId: string
  timestamp: Date
  mood: {
    valence: number // -5 to +5 (negative to positive)
    arousal: number // 0-10 (calm to excited)
    dominance: number // 0-10 (controlled to in-control)
  }
  context: {
    timeOfDay: number
    dayOfWeek: number
    gameResults: 'win' | 'loss' | 'draw' | 'none'
    socialFactors: string[]
    externalStressors: string[]
  }
  physicalFactors: {
    sleep: number // hours
    exercise: boolean
    nutrition: 'poor' | 'fair' | 'good' | 'excellent'
    hydration: 'low' | 'adequate' | 'good'
  }
  notes?: string
}

export interface PersonalizedRecommendation {
  userId: string
  timestamp: Date
  type: 'immediate' | 'session' | 'daily' | 'weekly' | 'long-term'
  category: 'emotional' | 'cognitive' | 'behavioral' | 'environmental'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  recommendation: {
    title: string
    description: string
    action: string
    rationale: string[]
    expectedBenefit: string
    timeInvestment: number // minutes
  }
  conditions: {
    whenToApply: string[]
    contraindications: string[]
    successMetrics: string[]
  }
  adaptations: {
    beginner: string
    intermediate: string
    advanced: string
  }
  tracking: {
    compliance: number // 0-1
    effectiveness: number // 0-1
    userFeedback: number // 1-5
    adjustmentsNeeded: string[]
  }
}

export interface AssessmentConsent {
  userId: string
  timestamp: Date
  assessmentType: string
  explicitConsent: boolean
  dataProcessingConsent: boolean
  educationalRecordConsent: boolean
  parentalConsent: boolean
  professionalOversight: boolean
  dataRetentionAcknowledged: boolean
  rightToWithdraw: boolean
  consentVersion: string
}

export interface ComplianceRecord {
  isCompliant: boolean
  violations: string[]
  timestamp: Date
  complianceFrameworks: string[]
  validatedBy: string
}

export interface PrivacySettings {
  dataMinimization: boolean
  anonymization: boolean
  pseudonymization: boolean
  encryptionRequired: boolean
  accessControls: string[]
  auditLogging: boolean
  retentionPeriodDays: number
  autoDelete: boolean
}

export interface EthicalGuidelines {
  minimumAge: number
  parentalConsentRequired: boolean
  professionalOversightRequired: boolean
  vulnerablePopulationProtections: boolean
  culturalSensitivity: boolean
  nonDiscrimination: boolean
  transparencyRequirement: boolean
  rightToExplanation: boolean
  beneficenceRequired: boolean
  nonMaleficenceRequired: boolean
}