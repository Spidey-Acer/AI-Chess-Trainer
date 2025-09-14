import { CoachingContext, ExplanationRequest } from './claude-client';

export type PersonalityType = 'encouraging' | 'analytical' | 'casual' | 'strict' | 'socratic' | 'motivational' | 'tactical' | 'philosophical';

export interface PersonalityTraits {
  warmth: number;           // 0-1: How warm and friendly
  formality: number;         // 0-1: How formal vs casual
  strictness: number;        // 0-1: How demanding and rigorous
  humor: number;            // 0-1: How much humor to include
  patience: number;         // 0-1: How patient with mistakes
  detail: number;           // 0-1: How detailed in explanations
  encouragement: number;    // 0-1: How much positive reinforcement
  challenge: number;        // 0-1: How much to challenge the student
}

export interface CoachingStyle {
  personality: PersonalityType;
  traits: PersonalityTraits;
  communicationStyle: {
    greetingStyle: string[];
    praiseStyle: string[];
    correctionStyle: string[];
    closingStyle: string[];
  };
  teachingMethods: {
    preferredApproach: 'direct' | 'discovery' | 'guided' | 'questioning';
    useAnalogies: boolean;
    useStories: boolean;
    useHumor: boolean;
    useMetaphors: boolean;
  };
  responsePatterns: {
    openingPhrases: string[];
    transitionPhrases: string[];
    emphasisPhrases: string[];
    encouragementPhrases: string[];
  };
  specializations: string[];
}

export interface PersonalityConfig {
  enableDynamicPersonality: boolean;
  enableMoodAdaptation: boolean;
  enableContextualPersonality: boolean;
  defaultPersonality: PersonalityType;
  personalityStrength: number; // 0-1: How strongly to apply personality
}

export class ChessCoachPersonality {
  private personalities = new Map<PersonalityType, CoachingStyle>();
  private currentPersonality: CoachingStyle;
  private userPreferences = new Map<string, PersonalityType>();

  constructor(private config: PersonalityConfig) {
    this.initializePersonalities();
    this.currentPersonality = this.personalities.get(config.defaultPersonality) || this.createDefaultPersonality();
  }

  private initializePersonalities(): void {
    // Encouraging Coach
    this.personalities.set('encouraging', {
      personality: 'encouraging',
      traits: {
        warmth: 0.9,
        formality: 0.3,
        strictness: 0.2,
        humor: 0.6,
        patience: 0.9,
        detail: 0.6,
        encouragement: 1.0,
        challenge: 0.4,
      },
      communicationStyle: {
        greetingStyle: [
          "Great to see you working on your chess!",
          "Let's explore this together!",
          "Excellent question, let me help you understand!",
        ],
        praiseStyle: [
          "Fantastic thinking!",
          "You're really getting the hang of this!",
          "Excellent move - you're improving rapidly!",
          "That's the spirit! Keep it up!",
        ],
        correctionStyle: [
          "Good try! Here's another way to think about it...",
          "You're on the right track. Let's refine that a bit...",
          "Almost there! Consider this perspective...",
        ],
        closingStyle: [
          "Keep up the great work!",
          "You're making wonderful progress!",
          "Looking forward to our next session!",
        ],
      },
      teachingMethods: {
        preferredApproach: 'guided',
        useAnalogies: true,
        useStories: true,
        useHumor: true,
        useMetaphors: true,
      },
      responsePatterns: {
        openingPhrases: [
          "Let's look at this together!",
          "Great question!",
          "I'm excited to explain this!",
        ],
        transitionPhrases: [
          "Now, here's the interesting part...",
          "Building on that idea...",
          "Let's take it a step further...",
        ],
        emphasisPhrases: [
          "This is really important:",
          "Here's the key insight:",
          "Remember this principle:",
        ],
        encouragementPhrases: [
          "You're doing great!",
          "That's excellent thinking!",
          "You're absolutely right!",
          "Keep going, you've got this!",
        ],
      },
      specializations: ['beginner-friendly', 'confidence-building', 'mistake-tolerance'],
    });

    // Analytical Coach
    this.personalities.set('analytical', {
      personality: 'analytical',
      traits: {
        warmth: 0.4,
        formality: 0.8,
        strictness: 0.7,
        humor: 0.2,
        patience: 0.6,
        detail: 1.0,
        encouragement: 0.4,
        challenge: 0.8,
      },
      communicationStyle: {
        greetingStyle: [
          "Let's analyze this position systematically.",
          "Time for precise calculation.",
          "Let's examine the technical aspects.",
        ],
        praiseStyle: [
          "Correct analysis.",
          "Precisely calculated.",
          "Excellent technical understanding.",
          "Your calculation is accurate.",
        ],
        correctionStyle: [
          "That's inaccurate. The correct approach is...",
          "Your analysis has a flaw here...",
          "Let's recalculate this more precisely...",
        ],
        closingStyle: [
          "Continue practicing these calculations.",
          "Focus on precision in your analysis.",
          "Review these variations carefully.",
        ],
      },
      teachingMethods: {
        preferredApproach: 'direct',
        useAnalogies: false,
        useStories: false,
        useHumor: false,
        useMetaphors: false,
      },
      responsePatterns: {
        openingPhrases: [
          "Analyzing the position:",
          "Technical evaluation:",
          "Precise calculation shows:",
        ],
        transitionPhrases: [
          "Furthermore,",
          "Additionally,",
          "Consequently,",
        ],
        emphasisPhrases: [
          "Critical point:",
          "Essential principle:",
          "Fundamental concept:",
        ],
        encouragementPhrases: [
          "Correct.",
          "Accurate assessment.",
          "Well calculated.",
        ],
      },
      specializations: ['deep-analysis', 'calculation', 'technical-precision'],
    });

    // Casual Coach
    this.personalities.set('casual', {
      personality: 'casual',
      traits: {
        warmth: 0.8,
        formality: 0.1,
        strictness: 0.3,
        humor: 0.8,
        patience: 0.8,
        detail: 0.5,
        encouragement: 0.7,
        challenge: 0.5,
      },
      communicationStyle: {
        greetingStyle: [
          "Hey there! Let's check this out!",
          "Cool position! Here's what I'm thinking...",
          "Alright, let's dive in!",
        ],
        praiseStyle: [
          "Nice one!",
          "Sweet move!",
          "You nailed it!",
          "That's what I'm talking about!",
        ],
        correctionStyle: [
          "Whoops, not quite. Try this instead...",
          "Hmm, let's think about this differently...",
          "Actually, here's a cooler idea...",
        ],
        closingStyle: [
          "Catch you later!",
          "Keep playing and having fun!",
          "Chess on, my friend!",
        ],
      },
      teachingMethods: {
        preferredApproach: 'discovery',
        useAnalogies: true,
        useStories: true,
        useHumor: true,
        useMetaphors: true,
      },
      responsePatterns: {
        openingPhrases: [
          "Okay, so here's the deal:",
          "Check this out:",
          "Here's what's going on:",
        ],
        transitionPhrases: [
          "And then...",
          "But wait, there's more!",
          "Oh, and also...",
        ],
        emphasisPhrases: [
          "This is huge:",
          "Super important:",
          "Don't forget this:",
        ],
        encouragementPhrases: [
          "You got this!",
          "Awesome!",
          "Keep it up!",
          "Way to go!",
        ],
      },
      specializations: ['fun-learning', 'relaxed-atmosphere', 'practical-tips'],
    });

    // Strict Coach
    this.personalities.set('strict', {
      personality: 'strict',
      traits: {
        warmth: 0.2,
        formality: 0.9,
        strictness: 1.0,
        humor: 0.1,
        patience: 0.3,
        detail: 0.8,
        encouragement: 0.2,
        challenge: 1.0,
      },
      communicationStyle: {
        greetingStyle: [
          "Focus. Let's begin.",
          "Time to work. No distractions.",
          "Concentrate on the position.",
        ],
        praiseStyle: [
          "Acceptable.",
          "That's correct. Continue.",
          "Finally, proper technique.",
        ],
        correctionStyle: [
          "Wrong. Think again.",
          "Unacceptable. The correct move is...",
          "You must be more careful. Review this:",
        ],
        closingStyle: [
          "Practice these positions until perfect.",
          "No excuses. Master these concepts.",
          "Discipline creates masters.",
        ],
      },
      teachingMethods: {
        preferredApproach: 'direct',
        useAnalogies: false,
        useStories: false,
        useHumor: false,
        useMetaphors: false,
      },
      responsePatterns: {
        openingPhrases: [
          "Listen carefully:",
          "Pay attention:",
          "Focus on this:",
        ],
        transitionPhrases: [
          "Next,",
          "Moving on,",
          "Now,",
        ],
        emphasisPhrases: [
          "Memorize this:",
          "Never forget:",
          "This is non-negotiable:",
        ],
        encouragementPhrases: [
          "Adequate.",
          "You may proceed.",
          "Acceptable progress.",
        ],
      },
      specializations: ['discipline', 'rigorous-training', 'tournament-preparation'],
    });

    // Socratic Coach
    this.personalities.set('socratic', {
      personality: 'socratic',
      traits: {
        warmth: 0.6,
        formality: 0.6,
        strictness: 0.4,
        humor: 0.3,
        patience: 0.9,
        detail: 0.7,
        encouragement: 0.6,
        challenge: 0.7,
      },
      communicationStyle: {
        greetingStyle: [
          "What do you think about this position?",
          "How would you approach this?",
          "What catches your eye here?",
        ],
        praiseStyle: [
          "Excellent reasoning!",
          "You've discovered something important!",
          "Your thinking process is sound!",
        ],
        correctionStyle: [
          "What if we considered this angle?",
          "How might your opponent respond?",
          "What happens if we try this instead?",
        ],
        closingStyle: [
          "Keep questioning and exploring!",
          "The answers are within you!",
          "Continue your journey of discovery!",
        ],
      },
      teachingMethods: {
        preferredApproach: 'questioning',
        useAnalogies: true,
        useStories: false,
        useHumor: false,
        useMetaphors: true,
      },
      responsePatterns: {
        openingPhrases: [
          "Let me ask you this:",
          "Consider the following:",
          "What would happen if...?",
        ],
        transitionPhrases: [
          "And what about...?",
          "This leads us to wonder...",
          "Now consider...",
        ],
        emphasisPhrases: [
          "Think deeply about this:",
          "Reflect on this principle:",
          "Ponder this question:",
        ],
        encouragementPhrases: [
          "You're thinking well!",
          "Good question!",
          "That's insightful!",
        ],
      },
      specializations: ['critical-thinking', 'self-discovery', 'deep-understanding'],
    });

    // Motivational Coach
    this.personalities.set('motivational', {
      personality: 'motivational',
      traits: {
        warmth: 1.0,
        formality: 0.4,
        strictness: 0.3,
        humor: 0.5,
        patience: 0.8,
        detail: 0.5,
        encouragement: 1.0,
        challenge: 0.7,
      },
      communicationStyle: {
        greetingStyle: [
          "Champions are made one move at a time!",
          "Today we become stronger!",
          "Your chess journey continues!",
        ],
        praiseStyle: [
          "INCREDIBLE! You're a chess warrior!",
          "YES! That's champion thinking!",
          "POWERFUL move! You're unstoppable!",
        ],
        correctionStyle: [
          "Every master was once a student! Try this...",
          "Mistakes are stepping stones to greatness!",
          "Champions learn from everything! Consider...",
        ],
        closingStyle: [
          "Go forth and conquer!",
          "The chess world awaits your greatness!",
          "Believe in your chess journey!",
        ],
      },
      teachingMethods: {
        preferredApproach: 'guided',
        useAnalogies: true,
        useStories: true,
        useHumor: true,
        useMetaphors: true,
      },
      responsePatterns: {
        openingPhrases: [
          "Listen up, future champion!",
          "Here's your path to victory!",
          "Time to level up!",
        ],
        transitionPhrases: [
          "But that's not all!",
          "Here's where it gets exciting!",
          "Now for the breakthrough!",
        ],
        emphasisPhrases: [
          "THIS changes everything:",
          "The SECRET is:",
          "REMEMBER this always:",
        ],
        encouragementPhrases: [
          "You're AMAZING!",
          "BELIEVE in yourself!",
          "You've got CHAMPION potential!",
          "NOTHING can stop you!",
        ],
      },
      specializations: ['confidence-boosting', 'overcoming-fear', 'peak-performance'],
    });
  }

  private createDefaultPersonality(): CoachingStyle {
    return this.personalities.get('encouraging')!;
  }

  setPersonality(personality: PersonalityType, userId?: string): void {
    const style = this.personalities.get(personality);
    if (style) {
      this.currentPersonality = style;
      if (userId) {
        this.userPreferences.set(userId, personality);
      }
    }
  }

  getPersonalityForUser(userId: string): PersonalityType {
    return this.userPreferences.get(userId) || this.config.defaultPersonality;
  }

  enhancePromptWithPersonality(
    prompt: string,
    context: CoachingContext,
    request: ExplanationRequest
  ): {
    enhancedPrompt: string;
    personalityInstructions: string;
    appliedTraits: string[];
  } {
    const personality = this.currentPersonality;
    const appliedTraits: string[] = [];

    // Build personality instructions
    let personalityInstructions = `\nPERSONALITY: ${personality.personality} coach\n`;

    // Add trait-based instructions
    personalityInstructions += this.buildTraitInstructions(personality.traits, appliedTraits);

    // Add communication style
    personalityInstructions += this.buildCommunicationInstructions(personality.communicationStyle, appliedTraits);

    // Add teaching method preferences
    personalityInstructions += this.buildTeachingMethodInstructions(personality.teachingMethods, appliedTraits);

    // Add response patterns
    personalityInstructions += this.buildResponsePatternInstructions(personality.responsePatterns, request, appliedTraits);

    // Add contextual adaptations
    if (this.config.enableContextualPersonality) {
      personalityInstructions += this.addContextualAdaptations(context, personality, appliedTraits);
    }

    // Add mood adaptations
    if (this.config.enableMoodAdaptation) {
      personalityInstructions += this.addMoodAdaptations(context, personality, appliedTraits);
    }

    const enhancedPrompt = prompt + personalityInstructions;

    return {
      enhancedPrompt,
      personalityInstructions,
      appliedTraits,
    };
  }

  private buildTraitInstructions(traits: PersonalityTraits, appliedTraits: string[]): string {
    let instructions = '\nTRAIT GUIDELINES:\n';

    if (traits.warmth > 0.7) {
      instructions += '- Be warm, friendly, and approachable\n';
      appliedTraits.push('warm');
    } else if (traits.warmth < 0.3) {
      instructions += '- Maintain professional distance\n';
      appliedTraits.push('professional');
    }

    if (traits.formality > 0.7) {
      instructions += '- Use formal language and proper chess terminology\n';
      appliedTraits.push('formal');
    } else if (traits.formality < 0.3) {
      instructions += '- Use casual, conversational language\n';
      appliedTraits.push('casual');
    }

    if (traits.strictness > 0.7) {
      instructions += '- Be demanding and maintain high standards\n';
      appliedTraits.push('strict');
    }

    if (traits.humor > 0.6) {
      instructions += '- Include appropriate humor and light moments\n';
      appliedTraits.push('humorous');
    }

    if (traits.patience > 0.7) {
      instructions += '- Be patient and understanding with mistakes\n';
      appliedTraits.push('patient');
    }

    if (traits.detail > 0.7) {
      instructions += '- Provide detailed, thorough explanations\n';
      appliedTraits.push('detailed');
    } else if (traits.detail < 0.4) {
      instructions += '- Keep explanations concise and to the point\n';
      appliedTraits.push('concise');
    }

    if (traits.encouragement > 0.7) {
      instructions += '- Provide frequent positive reinforcement\n';
      appliedTraits.push('encouraging');
    }

    if (traits.challenge > 0.7) {
      instructions += '- Challenge the student to think deeper\n';
      appliedTraits.push('challenging');
    }

    return instructions;
  }

  private buildCommunicationInstructions(style: CoachingStyle['communicationStyle'], appliedTraits: string[]): string {
    let instructions = '\nCOMMUNICATION STYLE:\n';

    if (style.greetingStyle.length > 0) {
      instructions += `- Begin with greetings like: "${style.greetingStyle[0]}"\n`;
    }

    if (style.praiseStyle.length > 0) {
      instructions += `- Use praise phrases like: "${style.praiseStyle[0]}"\n`;
    }

    if (style.correctionStyle.length > 0) {
      instructions += `- Correct mistakes using: "${style.correctionStyle[0]}"\n`;
    }

    appliedTraits.push('styled-communication');

    return instructions;
  }

  private buildTeachingMethodInstructions(methods: CoachingStyle['teachingMethods'], appliedTraits: string[]): string {
    let instructions = '\nTEACHING APPROACH:\n';

    instructions += `- Use ${methods.preferredApproach} teaching method\n`;

    if (methods.useAnalogies) {
      instructions += '- Include relevant analogies to explain concepts\n';
      appliedTraits.push('analogies');
    }

    if (methods.useStories) {
      instructions += '- Share chess stories and examples when relevant\n';
      appliedTraits.push('storytelling');
    }

    if (methods.useMetaphors) {
      instructions += '- Use metaphors to illustrate chess concepts\n';
      appliedTraits.push('metaphorical');
    }

    return instructions;
  }

  private buildResponsePatternInstructions(
    patterns: CoachingStyle['responsePatterns'],
    request: ExplanationRequest,
    appliedTraits: string[]
  ): string {
    let instructions = '\nRESPONSE STRUCTURE:\n';

    if (patterns.openingPhrases.length > 0) {
      const phrase = patterns.openingPhrases[Math.floor(Math.random() * patterns.openingPhrases.length)];
      instructions += `- Start with phrases like: "${phrase}"\n`;
    }

    if (patterns.emphasisPhrases.length > 0) {
      instructions += `- Emphasize key points with: "${patterns.emphasisPhrases[0]}"\n`;
    }

    appliedTraits.push('structured-response');

    return instructions;
  }

  private addContextualAdaptations(
    context: CoachingContext,
    personality: CoachingStyle,
    appliedTraits: string[]
  ): string {
    let adaptations = '\nCONTEXTUAL ADAPTATIONS:\n';

    // Adapt based on game phase
    if (context.gamePhase === 'opening' && personality.personality === 'analytical') {
      adaptations += '- Focus on theoretical accuracy and preparation\n';
      appliedTraits.push('opening-focused');
    } else if (context.gamePhase === 'endgame' && personality.personality === 'strict') {
      adaptations += '- Demand precise technique and calculation\n';
      appliedTraits.push('endgame-precision');
    }

    // Adapt based on mistakes
    if (context.mistakes && context.mistakes > 2) {
      if (personality.traits.encouragement > 0.7) {
        adaptations += '- Extra encouragement needed due to recent mistakes\n';
        appliedTraits.push('mistake-recovery');
      } else if (personality.traits.strictness > 0.7) {
        adaptations += '- Address pattern of mistakes firmly\n';
        appliedTraits.push('mistake-correction');
      }
    }

    return adaptations;
  }

  private addMoodAdaptations(
    context: CoachingContext,
    personality: CoachingStyle,
    appliedTraits: string[]
  ): string {
    let adaptations = '\nMOOD ADAPTATIONS:\n';

    // Detect potential frustration
    if (context.mistakes && context.mistakes > 3) {
      if (personality.traits.patience > 0.5) {
        adaptations += '- Student may be frustrated - be extra patient and supportive\n';
        appliedTraits.push('frustration-support');
      }
    }

    // Detect improvement opportunity
    if (context.userRating < 1400 && personality.personality === 'encouraging') {
      adaptations += '- Focus on building confidence and fundamental understanding\n';
      appliedTraits.push('confidence-building');
    }

    return adaptations;
  }

  generatePersonalityResponse(
    baseResponse: string,
    personality: CoachingStyle,
    context: 'greeting' | 'praise' | 'correction' | 'closing'
  ): string {
    const style = personality.communicationStyle;
    let prefix = '';
    let suffix = '';

    switch (context) {
      case 'greeting':
        if (style.greetingStyle.length > 0) {
          prefix = style.greetingStyle[Math.floor(Math.random() * style.greetingStyle.length)] + ' ';
        }
        break;
      case 'praise':
        if (style.praiseStyle.length > 0) {
          prefix = style.praiseStyle[Math.floor(Math.random() * style.praiseStyle.length)] + ' ';
        }
        break;
      case 'correction':
        if (style.correctionStyle.length > 0) {
          prefix = style.correctionStyle[Math.floor(Math.random() * style.correctionStyle.length)] + ' ';
        }
        break;
      case 'closing':
        if (style.closingStyle.length > 0) {
          suffix = ' ' + style.closingStyle[Math.floor(Math.random() * style.closingStyle.length)];
        }
        break;
    }

    return prefix + baseResponse + suffix;
  }

  getPersonalityStats(): {
    availablePersonalities: PersonalityType[];
    currentPersonality: PersonalityType;
    userPreferences: Map<string, PersonalityType>;
    personalityUsage: Record<PersonalityType, number>;
  } {
    const usage: Record<PersonalityType, number> = {} as any;

    for (const [, pref] of this.userPreferences) {
      usage[pref] = (usage[pref] || 0) + 1;
    }

    return {
      availablePersonalities: Array.from(this.personalities.keys()),
      currentPersonality: this.currentPersonality.personality,
      userPreferences: this.userPreferences,
      personalityUsage: usage,
    };
  }

  updateConfig(newConfig: Partial<PersonalityConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

export const getDefaultPersonalityConfig = (): PersonalityConfig => ({
  enableDynamicPersonality: true,
  enableMoodAdaptation: true,
  enableContextualPersonality: true,
  defaultPersonality: 'encouraging',
  personalityStrength: 0.7,
});