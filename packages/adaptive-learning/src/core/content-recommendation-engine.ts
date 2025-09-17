import {
  StudentModel,
  ChessProblem,
  ContentRecommendation,
  LearningGoal,
  SpacedRepetitionItem
} from '../types'
import { BayesianSkillTracker } from './bayesian-skill-tracker'
import * as ss from 'simple-statistics'

export class AdaptiveContentEngine {
  private bayesianTracker: BayesianSkillTracker
  
  // Recommendation parameters
  private readonly EXPLORATION_RATE = 0.15 // Thompson sampling exploration
  private readonly ZONE_OF_PROXIMAL_DEV = 0.15 // Optimal difficulty range
  private readonly NOVELTY_WEIGHT = 0.2
  private readonly GOAL_ALIGNMENT_WEIGHT = 0.3
  private readonly SKILL_MATCH_WEIGHT = 0.3
  private readonly SPACED_REP_WEIGHT = 0.2
  
  constructor() {
    this.bayesianTracker = new BayesianSkillTracker()
  }
  
  /**
   * Select next content using multi-armed bandit approach with collaborative filtering
   */
  async selectNextContent(
    studentModel: StudentModel,
    availableContent: ChessProblem[],
    learningGoals: LearningGoal[],
    spacedRepetitionDue: SpacedRepetitionItem[]
  ): Promise<ContentRecommendation[]> {
    const recommendations: ContentRecommendation[] = []

    // Filter content based on basic constraints
    const eligibleContent = this.filterEligibleContent(
      availableContent,
      studentModel
    )

    // Apply collaborative filtering to find similar students
    const similarStudents = await this.findSimilarStudents(studentModel)

    // Score each piece of content
    for (const problem of eligibleContent) {
      const recommendation = await this.scoreContent(
        problem,
        studentModel,
        learningGoals,
        spacedRepetitionDue,
        similarStudents
      )
      recommendations.push(recommendation)
    }

    // Apply Thompson Sampling for exploration/exploitation
    const sampledRecommendations = this.thompsonSampling(recommendations)

    // Apply Zone of Proximal Development filtering
    const zpdFilteredRecommendations = this.filterByZoneOfProximalDevelopment(
      sampledRecommendations,
      studentModel
    )

    // Sort by score and return top recommendations
    return zpdFilteredRecommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
  }
  
  /**
   * Calculate optimal review schedule using spaced repetition
   */
  calculateReviewSchedule(
    masteredConcepts: SpacedRepetitionItem[],
    studentRetentionCurve: number // Retention rate parameter
  ): SpacedRepetitionItem[] {
    const schedule: SpacedRepetitionItem[] = []
    const today = new Date()
    
    for (const item of masteredConcepts) {
      // Modified SM-2 algorithm with chess-specific adaptations
      const daysSinceReview = Math.floor(
        (today.getTime() - item.lastReviewDate.getTime()) / (1000 * 60 * 60 * 24)
      )
      
      // Calculate forgetting probability
      const retentionProbability = this.calculateRetention(
        daysSinceReview,
        item.currentInterval,
        studentRetentionCurve
      )
      
      // Schedule review if retention drops below threshold
      if (retentionProbability < 0.8 || today >= item.nextReviewDate) {
        // Adjust interval based on item difficulty and past performance
        const newInterval = this.calculateNextInterval(
          item.currentInterval,
          item.easeFactor,
          item.averageRecallRate
        )
        
        schedule.push({
          ...item,
          currentInterval: newInterval,
          nextReviewDate: new Date(today.getTime() + newInterval * 24 * 60 * 60 * 1000)
        })
      }
    }
    
    // Sort by urgency (items most likely to be forgotten first)
    return schedule.sort((a, b) => {
      const urgencyA = this.calculateReviewUrgency(a, today)
      const urgencyB = this.calculateReviewUrgency(b, today)
      return urgencyB - urgencyA
    })
  }
  
  /**
   * Generate personalized learning path
   */
  async generatePersonalizedCurriculum(
    studentModel: StudentModel,
    goals: LearningGoal[],
    availableContent: ChessProblem[],
    timeConstraints: { hoursPerWeek: number; weeks: number }
  ): Promise<{
    stages: Array<{
      week: number
      focus: string[]
      problems: ChessProblem[]
      estimatedTime: number
    }>
    totalProblems: number
    estimatedCompletion: Date
  }> {
    const stages = []
    const problemsPerWeek = Math.floor(
      (timeConstraints.hoursPerWeek * 60) / 3 // Assume 3 minutes per problem average
    )
    
    // Identify skill gaps and prioritize
    const skillPriorities = this.prioritizeSkills(studentModel, goals)
    
    for (let week = 1; week <= timeConstraints.weeks; week++) {
      const weekFocus = this.selectWeeklyFocus(skillPriorities, week, timeConstraints.weeks)
      
      // Select problems for this week
      const weekProblems = await this.selectWeekProblems(
        availableContent,
        weekFocus,
        problemsPerWeek,
        studentModel
      )
      
      // Update predicted skill levels for next week
      studentModel = this.predictSkillProgression(studentModel, weekProblems)
      
      stages.push({
        week,
        focus: weekFocus,
        problems: weekProblems,
        estimatedTime: weekProblems.length * 3 // minutes
      })
    }
    
    const totalProblems = stages.reduce((sum, stage) => sum + stage.problems.length, 0)
    const estimatedCompletion = new Date()
    estimatedCompletion.setDate(estimatedCompletion.getDate() + timeConstraints.weeks * 7)
    
    return {
      stages,
      totalProblems,
      estimatedCompletion
    }
  }
  
  // Private helper methods
  
  private filterEligibleContent(
    content: ChessProblem[],
    studentModel: StudentModel
  ): ChessProblem[] {
    return content.filter(problem => {
      // Filter out problems that are way too hard or too easy
      const skillLevel = this.getRelevantSkillLevel(problem, studentModel)
      const difficultyGap = Math.abs(problem.difficulty.overall - skillLevel / 100)
      
      // Keep problems within reasonable difficulty range
      return difficultyGap < 0.5
    })
  }
  
  private async scoreContent(
    problem: ChessProblem,
    studentModel: StudentModel,
    goals: LearningGoal[],
    spacedRepDue: SpacedRepetitionItem[]
  ): Promise<ContentRecommendation> {
    // Calculate component scores
    const skillAlignment = this.calculateSkillAlignment(problem, studentModel)
    const difficultyMatch = this.calculateDifficultyMatch(problem, studentModel)
    const novelty = this.calculateNovelty(problem, studentModel)
    const goalRelevance = this.calculateGoalRelevance(problem, goals)
    const spacedRepDue = this.isSpacedRepetitionDue(problem, spacedRepDue)
    
    // Weighted combination
    const score = 
      skillAlignment * this.SKILL_MATCH_WEIGHT +
      difficultyMatch * 0.2 +
      novelty * this.NOVELTY_WEIGHT +
      goalRelevance * this.GOAL_ALIGNMENT_WEIGHT +
      (spacedRepDue ? this.SPACED_REP_WEIGHT : 0)
    
    return {
      problem,
      score,
      reasoning: {
        skillAlignment,
        difficultyMatch,
        novelty,
        relevanceToGoals: goalRelevance,
        spacedRepetitionDue: spacedRepDue
      }
    }
  }
  
  private calculateSkillAlignment(
    problem: ChessProblem,
    studentModel: StudentModel
  ): number {
    // Find which skill this problem targets
    const targetSkill = this.problemTypeToSkill(problem.type)
    const skillRating = this.getSkillByName(studentModel, targetSkill)
    
    if (!skillRating) return 0
    
    // Problems should target weaker skills
    const weaknessScore = 1 - (skillRating.level / 100)
    
    // But with sufficient confidence in the assessment
    const confidenceMultiplier = skillRating.confidence
    
    return weaknessScore * confidenceMultiplier
  }
  
  private calculateDifficultyMatch(
    problem: ChessProblem,
    studentModel: StudentModel
  ): number {
    const skillLevel = this.getRelevantSkillLevel(problem, studentModel)
    const optimalDifficulty = (skillLevel / 100) + this.ZONE_OF_PROXIMAL_DEV
    
    // Calculate how close the problem difficulty is to optimal
    const distance = Math.abs(problem.difficulty.overall - optimalDifficulty)
    
    // Convert distance to score (closer is better)
    return Math.exp(-distance * 5) // Exponential decay
  }
  
  private calculateNovelty(
    problem: ChessProblem,
    studentModel: StudentModel
  ): number {
    // Check if similar problems were recently attempted
    const recentThemes = new Set<string>()
    
    for (const session of studentModel.recentSessions) {
      // Assume we track themes in session data
      // This is simplified - would need actual implementation
    }
    
    // Calculate theme overlap
    const overlap = problem.themes.filter(theme => recentThemes.has(theme)).length
    const noveltyScore = 1 - (overlap / problem.themes.length)
    
    return noveltyScore
  }
  
  private calculateGoalRelevance(
    problem: ChessProblem,
    goals: LearningGoal[]
  ): number {
    if (goals.length === 0) return 0.5 // Neutral if no goals
    
    let maxRelevance = 0
    
    for (const goal of goals) {
      // Check if problem targets the goal skill
      const problemSkill = this.problemTypeToSkill(problem.type)
      
      if (problemSkill === goal.targetSkill) {
        // Weight by goal priority
        const priorityWeight = goal.priority === 'high' ? 1.0 : 
                              goal.priority === 'medium' ? 0.7 : 0.4
        
        // Consider how much progress is needed
        const progressNeeded = (goal.targetLevel - goal.currentLevel) / 100
        
        const relevance = priorityWeight * progressNeeded
        maxRelevance = Math.max(maxRelevance, relevance)
      }
    }
    
    return maxRelevance
  }
  
  private isSpacedRepetitionDue(
    problem: ChessProblem,
    dueItems: SpacedRepetitionItem[]
  ): boolean {
    return dueItems.some(item => {
      // Check if this problem relates to a due review item
      // This is simplified - would need proper matching logic
      return item.type === 'pattern' && 
             problem.themes.some(theme => item.content === theme)
    })
  }
  
  private thompsonSampling(
    recommendations: ContentRecommendation[]
  ): ContentRecommendation[] {
    // Add random noise for exploration
    return recommendations.map(rec => {
      const explorationBonus = Math.random() < this.EXPLORATION_RATE 
        ? Math.random() * 0.2 
        : 0
      
      return {
        ...rec,
        score: rec.score + explorationBonus
      }
    })
  }
  
  private calculateRetention(
    daysSince: number,
    interval: number,
    retentionRate: number
  ): number {
    // Ebbinghaus forgetting curve
    const k = -Math.log(retentionRate) / interval
    return Math.exp(-k * daysSince)
  }
  
  private calculateNextInterval(
    currentInterval: number,
    easeFactor: number,
    recallRate: number
  ): number {
    // Modified SM-2 algorithm
    let newInterval: number
    
    if (recallRate < 0.6) {
      // Failed recall - reset interval
      newInterval = 1
    } else {
      // Successful recall - increase interval
      if (currentInterval === 0) {
        newInterval = 1
      } else if (currentInterval === 1) {
        newInterval = 6
      } else {
        newInterval = Math.round(currentInterval * easeFactor)
      }
    }
    
    // Cap at 365 days
    return Math.min(365, newInterval)
  }
  
  private calculateReviewUrgency(
    item: SpacedRepetitionItem,
    today: Date
  ): number {
    const daysOverdue = Math.floor(
      (today.getTime() - item.nextReviewDate.getTime()) / (1000 * 60 * 60 * 24)
    )
    
    // Higher urgency for more overdue items
    const overdueUrgency = Math.max(0, daysOverdue)
    
    // Higher urgency for items with lower ease (harder to remember)
    const difficultyUrgency = (2.5 - item.easeFactor) / 1.2
    
    return overdueUrgency + difficultyUrgency
  }
  
  private prioritizeSkills(
    studentModel: StudentModel,
    goals: LearningGoal[]
  ): Array<{ skill: string; priority: number }> {
    const priorities: Array<{ skill: string; priority: number }> = []
    
    // Add goal-based priorities
    for (const goal of goals) {
      const priority = goal.priority === 'high' ? 1.0 :
                       goal.priority === 'medium' ? 0.7 : 0.4
      
      priorities.push({
        skill: goal.targetSkill,
        priority: priority * (goal.targetLevel - goal.currentLevel) / 100
      })
    }
    
    // Add weakness-based priorities
    for (const weakness of studentModel.weaknesses) {
      const skillName = weakness.type.replace('weak_', '')
      const existing = priorities.find(p => p.skill === skillName)
      
      if (existing) {
        existing.priority += weakness.severity * 0.5
      } else {
        priorities.push({
          skill: skillName,
          priority: weakness.severity * 0.5
        })
      }
    }
    
    return priorities.sort((a, b) => b.priority - a.priority)
  }
  
  private selectWeeklyFocus(
    priorities: Array<{ skill: string; priority: number }>,
    week: number,
    totalWeeks: number
  ): string[] {
    // Focus on 2-3 skills per week
    const skillsPerWeek = 2
    
    // Rotate through priorities with some repetition
    const startIndex = (week - 1) % Math.max(1, priorities.length - skillsPerWeek + 1)
    
    return priorities
      .slice(startIndex, startIndex + skillsPerWeek)
      .map(p => p.skill)
  }
  
  private async selectWeekProblems(
    availableContent: ChessProblem[],
    focusSkills: string[],
    count: number,
    studentModel: StudentModel
  ): Promise<ChessProblem[]> {
    // Filter problems that match focus skills
    const relevantProblems = availableContent.filter(problem => {
      const problemSkill = this.problemTypeToSkill(problem.type)
      return focusSkills.includes(problemSkill)
    })
    
    // Sort by difficulty appropriateness
    const scoredProblems = relevantProblems.map(problem => ({
      problem,
      score: this.calculateDifficultyMatch(problem, studentModel)
    }))
    
    // Select top problems with some variety
    return scoredProblems
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map(sp => sp.problem)
  }
  
  private predictSkillProgression(
    studentModel: StudentModel,
    problems: ChessProblem[]
  ): StudentModel {
    // Simple prediction of skill improvement
    const updatedModel = { ...studentModel }
    
    for (const problem of problems) {
      const skill = this.problemTypeToSkill(problem.type)
      const skillRating = this.getSkillByName(updatedModel, skill)
      
      if (skillRating) {
        // Assume 70% success rate and small improvement
        const expectedImprovement = 0.5 * problem.difficulty.overall
        skillRating.level = Math.min(100, skillRating.level + expectedImprovement)
      }
    }
    
    return updatedModel
  }
  
  // Utility methods
  
  private problemTypeToSkill(type: ChessProblem['type']): string {
    const mapping: Record<ChessProblem['type'], string> = {
      'tactical_puzzle': 'tactical',
      'positional_evaluation': 'positionalPlay',
      'endgame_technique': 'endgame',
      'opening_theory': 'opening',
      'calculation_exercise': 'calculation',
      'pattern_recognition': 'patternRecognition',
      'strategic_planning': 'strategic',
      'time_management': 'timeManagement'
    }
    return mapping[type] || 'tactical'
  }
  
  private getSkillByName(model: StudentModel, skillName: string) {
    return (model.skills as any)[skillName]
  }
  
  private getRelevantSkillLevel(
    problem: ChessProblem,
    studentModel: StudentModel
  ): number {
    const skill = this.problemTypeToSkill(problem.type)
    const skillRating = this.getSkillByName(studentModel, skill)
    return skillRating?.level || 30
  }
}