import { ExplanationRequest, ClaudeResponse, CoachingContext } from './claude-client';
import { PersonalityType } from './coaching-personality';

export interface VoiceConfig {
  enableVoiceOutput: boolean;
  enableVoiceInput: boolean;
  enableRealtimeTranscription: boolean;
  voiceSettings: {
    speed: number;        // 0.5 - 2.0
    pitch: number;        // 0.0 - 2.0
    volume: number;       // 0.0 - 1.0
    voice: string;        // Voice ID or name
    language: string;     // Language code
  };
  transcriptionSettings: {
    language: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    noiseReduction: boolean;
  };
  audioSettings: {
    sampleRate: number;
    channels: number;
    bitDepth: number;
    format: 'wav' | 'mp3' | 'ogg';
  };
}

export interface VoicePersonality {
  personality: PersonalityType;
  voiceCharacteristics: {
    baseSpeed: number;
    emotionalRange: number;
    emphasisStrength: number;
    pauseFrequency: number;
  };
  speechPatterns: {
    useFiller: boolean;
    useEmphasis: boolean;
    useRhythm: boolean;
    naturalPauses: boolean;
  };
}

export interface TranscriptionResult {
  text: string;
  confidence: number;
  isFinal: boolean;
  timestamp: number;
  alternatives?: Array<{
    text: string;
    confidence: number;
  }>;
  wordTimings?: Array<{
    word: string;
    startTime: number;
    endTime: number;
    confidence: number;
  }>;
}

export interface VoiceResponse {
  text: string;
  audioBuffer?: ArrayBuffer;
  audioUrl?: string;
  duration: number;
  voiceSettings: VoiceConfig['voiceSettings'];
  ssml?: string; // Speech Synthesis Markup Language
}

export interface VoiceCoachingSession {
  id: string;
  startTime: number;
  endTime?: number;
  transcripts: TranscriptionResult[];
  responses: VoiceResponse[];
  context: CoachingContext;
  personalityUsed: PersonalityType;
  totalAudioDuration: number;
  averageResponseTime: number;
}

export class ChessVoiceCoach {
  private isListening = false;
  private recognition: SpeechRecognition | null = null;
  private synthesis: SpeechSynthesis | null = null;
  private currentSession: VoiceCoachingSession | null = null;
  private sessions = new Map<string, VoiceCoachingSession>();
  private personalityVoices = new Map<PersonalityType, VoicePersonality>();

  constructor(private config: VoiceConfig) {
    this.initializeVoiceAPIs();
    this.initializePersonalityVoices();
  }

  private initializeVoiceAPIs(): void {
    // Initialize Speech Recognition
    if (this.config.enableVoiceInput && typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = this.config.transcriptionSettings.continuous;
        this.recognition.interimResults = this.config.transcriptionSettings.interimResults;
        this.recognition.maxAlternatives = this.config.transcriptionSettings.maxAlternatives;
        this.recognition.lang = this.config.transcriptionSettings.language;
      } else {
        console.warn('Speech Recognition not supported in this browser');
      }
    }

    // Initialize Speech Synthesis
    if (this.config.enableVoiceOutput && typeof window !== 'undefined') {
      this.synthesis = window.speechSynthesis;
    }
  }

  private initializePersonalityVoices(): void {
    // Encouraging coach
    this.personalityVoices.set('encouraging', {
      personality: 'encouraging',
      voiceCharacteristics: {
        baseSpeed: 1.0,
        emotionalRange: 1.2,
        emphasisStrength: 1.1,
        pauseFrequency: 0.8,
      },
      speechPatterns: {
        useFiller: true,
        useEmphasis: true,
        useRhythm: true,
        naturalPauses: true,
      },
    });

    // Analytical coach
    this.personalityVoices.set('analytical', {
      personality: 'analytical',
      voiceCharacteristics: {
        baseSpeed: 0.9,
        emotionalRange: 0.6,
        emphasisStrength: 0.8,
        pauseFrequency: 1.2,
      },
      speechPatterns: {
        useFiller: false,
        useEmphasis: false,
        useRhythm: false,
        naturalPauses: true,
      },
    });

    // Casual coach
    this.personalityVoices.set('casual', {
      personality: 'casual',
      voiceCharacteristics: {
        baseSpeed: 1.1,
        emotionalRange: 1.3,
        emphasisStrength: 1.2,
        pauseFrequency: 0.6,
      },
      speechPatterns: {
        useFiller: true,
        useEmphasis: true,
        useRhythm: true,
        naturalPauses: false,
      },
    });

    // Strict coach
    this.personalityVoices.set('strict', {
      personality: 'strict',
      voiceCharacteristics: {
        baseSpeed: 0.8,
        emotionalRange: 0.4,
        emphasisStrength: 1.3,
        pauseFrequency: 1.5,
      },
      speechPatterns: {
        useFiller: false,
        useEmphasis: true,
        useRhythm: false,
        naturalPauses: true,
      },
    });

    // Socratic coach
    this.personalityVoices.set('socratic', {
      personality: 'socratic',
      voiceCharacteristics: {
        baseSpeed: 0.85,
        emotionalRange: 0.8,
        emphasisStrength: 0.9,
        pauseFrequency: 1.8,
      },
      speechPatterns: {
        useFiller: true,
        useEmphasis: false,
        useRhythm: true,
        naturalPauses: true,
      },
    });

    // Motivational coach
    this.personalityVoices.set('motivational', {
      personality: 'motivational',
      voiceCharacteristics: {
        baseSpeed: 1.2,
        emotionalRange: 1.5,
        emphasisStrength: 1.4,
        pauseFrequency: 0.5,
      },
      speechPatterns: {
        useFiller: false,
        useEmphasis: true,
        useRhythm: true,
        naturalPauses: false,
      },
    });
  }

  async startVoiceCoaching(
    context: CoachingContext,
    personality: PersonalityType = 'encouraging'
  ): Promise<string> {
    const sessionId = this.generateSessionId();

    this.currentSession = {
      id: sessionId,
      startTime: Date.now(),
      transcripts: [],
      responses: [],
      context,
      personalityUsed: personality,
      totalAudioDuration: 0,
      averageResponseTime: 0,
    };

    this.sessions.set(sessionId, this.currentSession);

    // Start listening if voice input is enabled
    if (this.config.enableVoiceInput) {
      await this.startListening();
    }

    return sessionId;
  }

  async stopVoiceCoaching(): Promise<void> {
    if (this.currentSession) {
      this.currentSession.endTime = Date.now();
      this.calculateSessionStats();
    }

    await this.stopListening();
    this.currentSession = null;
  }

  async startListening(): Promise<void> {
    if (!this.recognition || this.isListening) return;

    return new Promise((resolve, reject) => {
      this.recognition!.onstart = () => {
        this.isListening = true;
        console.log('Voice recognition started');
        resolve();
      };

      this.recognition!.onresult = (event) => {
        this.handleTranscriptionResult(event);
      };

      this.recognition!.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        this.isListening = false;
        reject(new Error(`Speech recognition error: ${event.error}`));
      };

      this.recognition!.onend = () => {
        this.isListening = false;
        console.log('Voice recognition ended');
      };

      this.recognition!.start();
    });
  }

  async stopListening(): Promise<void> {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  private handleTranscriptionResult(event: SpeechRecognitionEvent): void {
    if (!this.currentSession) return;

    const result = event.results[event.results.length - 1];
    const transcript: TranscriptionResult = {
      text: result[0].transcript,
      confidence: result[0].confidence,
      isFinal: result.isFinal,
      timestamp: Date.now(),
      alternatives: Array.from(result).slice(1, this.config.transcriptionSettings.maxAlternatives).map(alt => ({
        text: alt.transcript,
        confidence: alt.confidence,
      })),
    };

    this.currentSession.transcripts.push(transcript);

    // If final result, process the command
    if (transcript.isFinal) {
      this.processVoiceCommand(transcript.text);
    }
  }

  private async processVoiceCommand(command: string): Promise<void> {
    if (!this.currentSession) return;

    // Parse the command to create an explanation request
    const request = this.parseVoiceCommand(command, this.currentSession.context);

    if (request) {
      // This would integrate with the main Claude client to get the response
      const response = await this.getExplanationResponse(request);

      // Convert to voice and play
      await this.speakResponse(response, this.currentSession.personalityUsed);
    }
  }

  private parseVoiceCommand(command: string, context: CoachingContext): ExplanationRequest | null {
    const lowerCommand = command.toLowerCase();

    // Basic command parsing - in a real implementation, this would be more sophisticated
    if (lowerCommand.includes('explain') && lowerCommand.includes('move')) {
      return {
        type: 'move',
        context,
        question: command,
      };
    } else if (lowerCommand.includes('analyze') && lowerCommand.includes('position')) {
      return {
        type: 'position',
        context,
        question: command,
      };
    } else if (lowerCommand.includes('opening')) {
      return {
        type: 'opening',
        context,
        question: command,
      };
    } else if (lowerCommand.includes('tactic')) {
      return {
        type: 'tactical',
        context,
        question: command,
      };
    } else {
      return {
        type: 'strategic',
        context,
        question: command,
      };
    }
  }

  private async getExplanationResponse(request: ExplanationRequest): Promise<ClaudeResponse> {
    // This would integrate with the main ClaudeChessCoach instance
    // For now, return a mock response
    return {
      explanation: "This is a sample explanation that would come from Claude.",
      keyPoints: ["Key point 1", "Key point 2"],
      suggestions: ["Suggestion 1", "Suggestion 2"],
      confidence: 0.8,
      difficulty: request.context.userLevel as 'beginner' | 'intermediate' | 'advanced',
    };
  }

  async speakResponse(
    response: ClaudeResponse,
    personality: PersonalityType = 'encouraging'
  ): Promise<VoiceResponse> {
    if (!this.synthesis || !this.config.enableVoiceOutput) {
      throw new Error('Voice output not available');
    }

    const voicePersonality = this.personalityVoices.get(personality);
    const ssml = this.generateSSML(response, voicePersonality);

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(ssml);

      // Apply personality-based voice settings
      if (voicePersonality) {
        utterance.rate = this.config.voiceSettings.speed * voicePersonality.voiceCharacteristics.baseSpeed;
        utterance.pitch = this.config.voiceSettings.pitch;
        utterance.volume = this.config.voiceSettings.volume;
      } else {
        utterance.rate = this.config.voiceSettings.speed;
        utterance.pitch = this.config.voiceSettings.pitch;
        utterance.volume = this.config.voiceSettings.volume;
      }

      // Set voice if specified
      const voices = this.synthesis!.getVoices();
      const selectedVoice = voices.find(voice =>
        voice.name === this.config.voiceSettings.voice ||
        voice.lang === this.config.voiceSettings.language
      );

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => {
        console.log('Speaking started');
      };

      utterance.onend = () => {
        const voiceResponse: VoiceResponse = {
          text: response.explanation,
          duration: Date.now() - startTime,
          voiceSettings: this.config.voiceSettings,
          ssml,
        };

        if (this.currentSession) {
          this.currentSession.responses.push(voiceResponse);
          this.currentSession.totalAudioDuration += voiceResponse.duration;
        }

        resolve(voiceResponse);
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);
        reject(new Error(`Speech synthesis error: ${event.error}`));
      };

      const startTime = Date.now();
      this.synthesis!.speak(utterance);
    });
  }

  private generateSSML(response: ClaudeResponse, personality?: VoicePersonality): string {
    let ssml = response.explanation;

    if (!personality) return ssml;

    // Add personality-based SSML markup
    if (personality.speechPatterns.useEmphasis) {
      // Emphasize key points
      response.keyPoints.forEach(point => {
        ssml = ssml.replace(point, `<emphasis level="moderate">${point}</emphasis>`);
      });
    }

    if (personality.speechPatterns.naturalPauses) {
      // Add natural pauses
      ssml = ssml.replace(/\./g, '.<break time="300ms"/>');
      ssml = ssml.replace(/,/g, ',<break time="200ms"/>');
    }

    if (personality.speechPatterns.useRhythm) {
      // Add prosody for rhythm
      ssml = `<prosody rate="${personality.voiceCharacteristics.baseSpeed}">${ssml}</prosody>`;
    }

    if (personality.speechPatterns.useFiller) {
      // Add appropriate filler words based on personality
      const fillers = this.getFillerWords(personality.personality);
      ssml = this.addFillerWords(ssml, fillers);
    }

    return `<speak>${ssml}</speak>`;
  }

  private getFillerWords(personality: PersonalityType): string[] {
    switch (personality) {
      case 'encouraging':
        return ['you know', 'right', 'okay'];
      case 'casual':
        return ['like', 'you know', 'um', 'so'];
      case 'socratic':
        return ['well', 'now', 'consider'];
      default:
        return [];
    }
  }

  private addFillerWords(text: string, fillers: string[]): string {
    if (fillers.length === 0) return text;

    const sentences = text.split('.');
    return sentences.map(sentence => {
      if (Math.random() < 0.3 && sentence.trim().length > 20) {
        const filler = fillers[Math.floor(Math.random() * fillers.length)];
        const words = sentence.trim().split(' ');
        const insertPos = Math.floor(words.length / 2);
        words.splice(insertPos, 0, `${filler},`);
        return words.join(' ');
      }
      return sentence;
    }).join('.');
  }

  private calculateSessionStats(): void {
    if (!this.currentSession) return;

    const session = this.currentSession;
    const responseCount = session.responses.length;

    if (responseCount > 0) {
      const totalResponseTime = session.responses.reduce((sum, r) => sum + r.duration, 0);
      session.averageResponseTime = totalResponseTime / responseCount;
    }
  }

  private generateSessionId(): string {
    return `voice_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Real-time transcription methods
  async startRealtimeTranscription(): Promise<void> {
    if (!this.config.enableRealtimeTranscription) {
      throw new Error('Real-time transcription not enabled');
    }

    if (this.isListening) {
      throw new Error('Already listening');
    }

    await this.startListening();
  }

  stopRealtimeTranscription(): void {
    this.stopListening();
  }

  getTranscriptionHistory(sessionId?: string): TranscriptionResult[] {
    if (sessionId) {
      const session = this.sessions.get(sessionId);
      return session ? session.transcripts : [];
    }

    return this.currentSession ? this.currentSession.transcripts : [];
  }

  // Session management
  getSession(sessionId: string): VoiceCoachingSession | undefined {
    return this.sessions.get(sessionId);
  }

  getAllSessions(): VoiceCoachingSession[] {
    return Array.from(this.sessions.values());
  }

  getSessionStats(): {
    totalSessions: number;
    averageSessionDuration: number;
    totalAudioDuration: number;
    averageResponseTime: number;
    personalityUsage: Record<PersonalityType, number>;
  } {
    const sessions = Array.from(this.sessions.values());
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        averageSessionDuration: 0,
        totalAudioDuration: 0,
        averageResponseTime: 0,
        personalityUsage: {} as any,
      };
    }

    const totalSessionDuration = sessions.reduce((sum, s) => {
      const endTime = s.endTime || Date.now();
      return sum + (endTime - s.startTime);
    }, 0);

    const totalAudioDuration = sessions.reduce((sum, s) => sum + s.totalAudioDuration, 0);

    const totalResponseTime = sessions.reduce((sum, s) => sum + s.averageResponseTime * s.responses.length, 0);
    const totalResponses = sessions.reduce((sum, s) => sum + s.responses.length, 0);

    const personalityUsage: Record<PersonalityType, number> = {} as any;
    sessions.forEach(s => {
      personalityUsage[s.personalityUsed] = (personalityUsage[s.personalityUsed] || 0) + 1;
    });

    return {
      totalSessions,
      averageSessionDuration: totalSessionDuration / totalSessions,
      totalAudioDuration,
      averageResponseTime: totalResponses > 0 ? totalResponseTime / totalResponses : 0,
      personalityUsage,
    };
  }

  updateConfig(newConfig: Partial<VoiceConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Reinitialize APIs if necessary
    if (newConfig.enableVoiceInput !== undefined || newConfig.enableVoiceOutput !== undefined) {
      this.initializeVoiceAPIs();
    }
  }

  // Cleanup
  destroy(): void {
    this.stopVoiceCoaching();

    if (this.recognition) {
      this.recognition.abort();
      this.recognition = null;
    }

    if (this.synthesis) {
      this.synthesis.cancel();
      this.synthesis = null;
    }
  }
}

export const getDefaultVoiceConfig = (): VoiceConfig => ({
  enableVoiceOutput: true,
  enableVoiceInput: true,
  enableRealtimeTranscription: true,
  voiceSettings: {
    speed: 1.0,
    pitch: 1.0,
    volume: 0.8,
    voice: 'default',
    language: 'en-US',
  },
  transcriptionSettings: {
    language: 'en-US',
    continuous: true,
    interimResults: true,
    maxAlternatives: 3,
    noiseReduction: true,
  },
  audioSettings: {
    sampleRate: 44100,
    channels: 2,
    bitDepth: 16,
    format: 'wav',
  },
});