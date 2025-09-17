export { CurriculumAIGenerator } from './ai/curriculum-generator';
export { AssessmentToolsService } from './core/assessment-tools';

export * from './types';

export type {
  CurriculumPrompt,
  CurriculumExample,
  AIGenerationRequest
} from './ai/curriculum-generator';

export type {
  AssessmentConfiguration,
  QuestionBank,
  AssessmentQuestion,
  AssessmentAnalytics,
  QuestionAnalysis,
  SkillAnalysis,
  ProgressMilestone,
  MilestoneCriteria,
  MilestoneAssessment,
  MilestoneRecognition
} from './core/assessment-tools';