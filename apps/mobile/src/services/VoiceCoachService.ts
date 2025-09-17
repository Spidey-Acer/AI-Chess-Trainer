import * as Speech from 'expo-speech';
import { Audio, AVPlaybackStatus } from 'expo-av';
import Voice from 'react-native-voice';
import { CoachingService } from '@chessmind/ai-coach';

export interface VoiceCoachConfig {
  language: string;
  voice: string;
  speed: number;
  pitch: number;
  volume: number;
  enableHints: boolean;
  enableAnalysis: boolean;
  enableEncouragement: boolean;
  autoSpeak: boolean;
}

export interface VoiceCommand {
  command: string;
  confidence: number;
  alternatives: string[];
  timestamp: Date;
}

export interface SpeechResult {
  text: string;
  duration: number;
  success: boolean;
  error?: string;
}

export class VoiceCoachService {
  private static instance: VoiceCoachService | null = null;
  private isListening = false;
  private isSpeaking = false;
  private currentSound: Audio.Sound | null = null;
  private config: VoiceCoachConfig;
  private voiceCommandCallbacks: ((command: VoiceCommand) => void)[] = [];
  private speechResultCallbacks: ((result: SpeechResult) => void)[] = [];

  private constructor() {
    this.config = {
      language: 'en-US',
      voice: 'com.apple.ttsbundle.Samantha-compact', // iOS default
      speed: 0.5,
      pitch: 1.0,
      volume: 0.8,
      enableHints: true,
      enableAnalysis: true,
      enableEncouragement: true,
      autoSpeak: false,
    };

    this.initializeVoice();
    this.initializeAudio();
  }

  static getInstance(): VoiceCoachService {
    if (!VoiceCoachService.instance) {
      VoiceCoachService.instance = new VoiceCoachService();
    }
    return VoiceCoachService.instance;
  }

  private async initializeVoice() {
    try {
      // Initialize voice recognition
      Voice.onSpeechStart = this.onSpeechStart.bind(this);
      Voice.onSpeechRecognized = this.onSpeechRecognized.bind(this);
      Voice.onSpeechEnd = this.onSpeechEnd.bind(this);
      Voice.onSpeechError = this.onSpeechError.bind(this);
      Voice.onSpeechResults = this.onSpeechResults.bind(this);
      Voice.onSpeechPartialResults = this.onSpeechPartialResults.bind(this);
      Voice.onSpeechVolumeChanged = this.onSpeechVolumeChanged.bind(this);

      // Check if voice recognition is available
      const available = await Voice.isAvailable();
      console.log('Voice recognition available:', available);
    } catch (error) {
      console.error('Failed to initialize voice recognition:', error);
    }
  }

  private async initializeAudio() {
    try {
      // Set audio mode for voice coaching
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  }

  // Configuration methods
  updateConfig(updates: Partial<VoiceCoachConfig>) {
    this.config = { ...this.config, ...updates };
  }

  getConfig(): VoiceCoachConfig {
    return { ...this.config };
  }

  // Speech-to-text methods
  async startListening(): Promise<void> {
    if (this.isListening) {
      await this.stopListening();
    }

    try {
      this.isListening = true;
      await Voice.start(this.config.language);
    } catch (error) {
      this.isListening = false;
      console.error('Failed to start voice recognition:', error);
      throw error;
    }
  }

  async stopListening(): Promise<void> {
    if (!this.isListening) return;

    try {
      await Voice.stop();
      this.isListening = false;
    } catch (error) {
      console.error('Failed to stop voice recognition:', error);
    }
  }

  isCurrentlyListening(): boolean {
    return this.isListening;
  }

  // Text-to-speech methods
  async speak(text: string, options?: {
    interrupt?: boolean;
    onDone?: () => void;
    onStart?: () => void;
    onError?: (error: any) => void;
  }): Promise<SpeechResult> {
    const startTime = Date.now();

    try {
      if (this.isSpeaking && options?.interrupt) {
        await this.stopSpeaking();
      }

      if (this.isSpeaking && !options?.interrupt) {
        throw new Error('Already speaking');
      }

      this.isSpeaking = true;

      return new Promise((resolve) => {
        Speech.speak(text, {
          language: this.config.language,
          pitch: this.config.pitch,
          rate: this.config.speed,
          volume: this.config.volume,
          voice: this.config.voice,
          onStart: () => {
            options?.onStart?.();
          },
          onDone: () => {
            this.isSpeaking = false;
            const duration = Date.now() - startTime;
            options?.onDone?.();
            resolve({
              text,
              duration,
              success: true,
            });
          },
          onError: (error) => {
            this.isSpeaking = false;
            const duration = Date.now() - startTime;
            options?.onError?.(error);
            resolve({
              text,
              duration,
              success: false,
              error: error.message,
            });
          },
          onStopped: () => {
            this.isSpeaking = false;
            const duration = Date.now() - startTime;
            resolve({
              text,
              duration,
              success: true,
            });
          },
        });
      });
    } catch (error) {
      this.isSpeaking = false;
      const duration = Date.now() - startTime;
      return {
        text,
        duration,
        success: false,
        error: (error as Error).message,
      };
    }
  }

  async stopSpeaking(): Promise<void> {
    if (!this.isSpeaking) return;

    try {
      Speech.stop();
      this.isSpeaking = false;
    } catch (error) {
      console.error('Failed to stop speech:', error);
    }
  }

  isCurrentlySpeaking(): boolean {
    return this.isSpeaking;
  }

  // AI Coaching integration
  async provideHint(position: string, playerLevel: number): Promise<void> {
    if (!this.config.enableHints) return;

    try {
      const hint = await CoachingService.getHint(position, playerLevel);
      const hintText = this.formatHintForSpeech(hint);

      if (this.config.autoSpeak) {
        await this.speak(hintText);
      }

      // Trigger callback for UI updates
      this.speechResultCallbacks.forEach(callback => {
        callback({
          text: hintText,
          duration: 0,
          success: true,
        });
      });
    } catch (error) {
      console.error('Failed to provide hint:', error);
    }
  }

  async announceMove(move: string, analysis?: any): Promise<void> {
    try {
      let announcement = this.formatMoveAnnouncement(move);

      if (analysis && this.config.enableAnalysis) {
        announcement += '. ' + this.formatAnalysisForSpeech(analysis);
      }

      if (this.config.autoSpeak) {
        await this.speak(announcement);
      }
    } catch (error) {
      console.error('Failed to announce move:', error);
    }
  }

  async provideEncouragement(gameState: any): Promise<void> {
    if (!this.config.enableEncouragement) return;

    try {
      const encouragement = await this.generateEncouragement(gameState);

      if (this.config.autoSpeak) {
        await this.speak(encouragement);
      }
    } catch (error) {
      console.error('Failed to provide encouragement:', error);
    }
  }

  // Voice command processing
  async processVoiceCommand(command: string): Promise<any> {
    const normalizedCommand = command.toLowerCase().trim();

    // Chess move commands
    if (this.isMoveCommand(normalizedCommand)) {
      return this.parseMoveCommand(normalizedCommand);
    }

    // Action commands
    if (normalizedCommand.includes('hint') || normalizedCommand.includes('help')) {
      return { type: 'hint' };
    }

    if (normalizedCommand.includes('undo') || normalizedCommand.includes('take back')) {
      return { type: 'undo' };
    }

    if (normalizedCommand.includes('resign') || normalizedCommand.includes('give up')) {
      return { type: 'resign' };
    }

    if (normalizedCommand.includes('draw') || normalizedCommand.includes('offer draw')) {
      return { type: 'draw' };
    }

    if (normalizedCommand.includes('analyze') || normalizedCommand.includes('analysis')) {
      return { type: 'analyze' };
    }

    // Settings commands
    if (normalizedCommand.includes('faster') || normalizedCommand.includes('speed up')) {
      return { type: 'speed', value: Math.min(this.config.speed + 0.2, 1.0) };
    }

    if (normalizedCommand.includes('slower') || normalizedCommand.includes('slow down')) {
      return { type: 'speed', value: Math.max(this.config.speed - 0.2, 0.1) };
    }

    if (normalizedCommand.includes('louder') || normalizedCommand.includes('volume up')) {
      return { type: 'volume', value: Math.min(this.config.volume + 0.2, 1.0) };
    }

    if (normalizedCommand.includes('quieter') || normalizedCommand.includes('volume down')) {
      return { type: 'volume', value: Math.max(this.config.volume - 0.2, 0.1) };
    }

    return { type: 'unknown', command: normalizedCommand };
  }

  // Event handlers for voice recognition
  private onSpeechStart() {
    console.log('Speech recognition started');
  }

  private onSpeechRecognized() {
    console.log('Speech recognized');
  }

  private onSpeechEnd() {
    console.log('Speech recognition ended');
    this.isListening = false;
  }

  private onSpeechError(error: any) {
    console.error('Speech recognition error:', error);
    this.isListening = false;
  }

  private onSpeechResults(event: any) {
    const results = event.value;
    if (results && results.length > 0) {
      const command: VoiceCommand = {
        command: results[0],
        confidence: 1.0, // Voice doesn't provide confidence scores
        alternatives: results.slice(1),
        timestamp: new Date(),
      };

      this.voiceCommandCallbacks.forEach(callback => callback(command));
    }
  }

  private onSpeechPartialResults(event: any) {
    // Handle partial results if needed
  }

  private onSpeechVolumeChanged(event: any) {
    // Handle volume changes if needed
  }

  // Helper methods
  private formatHintForSpeech(hint: any): string {
    // Convert chess notation to speech-friendly format
    return hint.text || 'Consider your options carefully.';
  }

  private formatMoveAnnouncement(move: string): string {
    // Convert UCI notation to speech
    // e.g., "e2e4" becomes "pawn to e4"
    return `Move ${move}`;
  }

  private formatAnalysisForSpeech(analysis: any): string {
    if (analysis.evaluation) {
      const eval = analysis.evaluation;
      if (eval > 100) return 'You have a winning advantage';
      if (eval > 50) return 'You have a good position';
      if (eval > -50) return 'The position is balanced';
      if (eval > -100) return 'You are slightly behind';
      return 'You are in a difficult position';
    }
    return '';
  }

  private async generateEncouragement(gameState: any): Promise<string> {
    const encouragements = [
      'Great move! Keep it up!',
      'You\'re playing well!',
      'Nice tactics!',
      'Excellent strategy!',
      'You\'re improving!',
    ];

    return encouragements[Math.floor(Math.random() * encouragements.length)];
  }

  private isMoveCommand(command: string): boolean {
    // Check if command looks like a chess move
    const movePattern = /^([a-h][1-8])\s*(to\s*)?([a-h][1-8])$/;
    const piecePattern = /^(pawn|knight|bishop|rook|queen|king)\s*(to\s*)?([a-h][1-8])$/;

    return movePattern.test(command) || piecePattern.test(command);
  }

  private parseMoveCommand(command: string): any {
    // Parse voice command into chess move
    // This is simplified - real implementation would be more complex
    const movePattern = /^([a-h][1-8])\s*(to\s*)?([a-h][1-8])$/;
    const match = command.match(movePattern);

    if (match) {
      return {
        type: 'move',
        from: match[1],
        to: match[3],
      };
    }

    return { type: 'unknown', command };
  }

  // Callback registration
  onVoiceCommand(callback: (command: VoiceCommand) => void) {
    this.voiceCommandCallbacks.push(callback);
  }

  onSpeechResult(callback: (result: SpeechResult) => void) {
    this.speechResultCallbacks.push(callback);
  }

  // Cleanup
  destroy() {
    Voice.destroy().then(() => {
      Voice.removeAllListeners();
    });

    if (this.currentSound) {
      this.currentSound.unloadAsync();
    }

    this.voiceCommandCallbacks = [];
    this.speechResultCallbacks = [];
    VoiceCoachService.instance = null;
  }
}