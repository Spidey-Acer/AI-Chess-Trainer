import { EventEmitter } from "events";

export interface VoiceConfig {
  language: string;
  voice?: string;
  rate: number;
  pitch: number;
  volume: number;
  enableSpeechRecognition: boolean;
  enableSpeechSynthesis: boolean;
  autoSpeak: boolean;
  interruptible: boolean;
}

export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
  alternatives?: Array<{
    transcript: string;
    confidence: number;
  }>;
}

export interface VoiceCommand {
  command: string;
  patterns: string[];
  handler: (params: string[]) => Promise<void>;
  description: string;
  examples: string[];
}

export interface VoiceResponse {
  text: string;
  priority: "low" | "medium" | "high";
  interruptible: boolean;
  metadata?: {
    type: "explanation" | "feedback" | "instruction" | "confirmation";
    context?: any;
  };
}

export class VoiceCoach extends EventEmitter {
  private synthesis: SpeechSynthesis | null = null;
  private recognition: any = null; // SpeechRecognition
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isListening = false;
  private isSpeaking = false;
  private voiceQueue: VoiceResponse[] = [];
  private availableVoices: SpeechSynthesisVoice[] = [];
  private commands = new Map<string, VoiceCommand>();

  constructor(private config: VoiceConfig) {
    super();
    this.initializeSpeechAPIs();
    this.setupVoiceCommands();
  }

  /**
   * Initialize Web Speech APIs
   */
  private initializeSpeechAPIs(): void {
    // Initialize Speech Synthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && this.config.enableSpeechSynthesis) {
      this.synthesis = window.speechSynthesis;
      this.loadVoices();

      // Handle voices changed event
      this.synthesis.addEventListener('voiceschanged', () => {
        this.loadVoices();
      });
    }

    // Initialize Speech Recognition
    if (typeof window !== 'undefined' && this.config.enableSpeechRecognition) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.setupSpeechRecognition();
      } else {
        console.warn('Speech Recognition not supported in this browser');
        this.emit('error', new Error('Speech Recognition not supported'));
      }
    }
  }

  /**
   * Setup speech recognition configuration
   */
  private setupSpeechRecognition(): void {
    if (!this.recognition) return;

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = this.config.language;
    this.recognition.maxAlternatives = 3;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.emit('listeningStart');
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.emit('listeningEnd');
    };

    this.recognition.onresult = (event: any) => {
      const results: SpeechRecognitionResult[] = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript?.trim() || '';
        const confidence = result[0]?.confidence || 0;

        results.push({
          transcript,
          confidence,
          isFinal: result.isFinal,
          alternatives: Array.from(result).slice(1).map((alt: any) => ({
            transcript: alt?.transcript || '',
            confidence: alt?.confidence || 0
          }))
        });

        // Process final results
        if (result.isFinal) {
          this.processSpeechInput(transcript, confidence);
        }
      }

      this.emit('speechResult', results);
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.emit('error', new Error(`Speech recognition error: ${event.error}`));
    };

    this.recognition.onnomatch = () => {
      this.emit('noMatch');
    };
  }

  /**
   * Load available voices
   */
  private loadVoices(): void {
    if (!this.synthesis) return;

    this.availableVoices = this.synthesis.getVoices();

    // Filter for preferred language
    const languageVoices = this.availableVoices.filter(voice =>
      voice.lang.startsWith(this.config.language.split('-')[0])
    );

    this.emit('voicesLoaded', {
      all: this.availableVoices,
      filtered: languageVoices
    });
  }

  /**
   * Start listening for voice input
   */
  async startListening(): Promise<void> {
    if (!this.recognition) {
      throw new Error('Speech recognition not available');
    }

    if (this.isListening) {
      return;
    }

    // Stop current speech if interruptible
    if (this.isSpeaking && this.config.interruptible) {
      this.stopSpeaking();
    }

    try {
      this.recognition.start();
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      this.emit('error', error);
    }
  }

  /**
   * Stop listening for voice input
   */
  stopListening(): void {
    if (!this.recognition || !this.isListening) {
      return;
    }

    this.recognition.stop();
  }

  /**
   * Speak text using speech synthesis
   */
  async speak(response: VoiceResponse): Promise<void> {
    if (!this.synthesis || !this.config.enableSpeechSynthesis) {
      console.warn('Speech synthesis not available');
      return;
    }

    // Add to queue or speak immediately based on priority
    if (this.isSpeaking && response.priority !== "high") {
      this.voiceQueue.push(response);
      return;
    }

    // Stop current speech if new one has higher priority
    if (this.isSpeaking && response.priority === "high") {
      this.stopSpeaking();
    }

    await this.speakText(response.text, response.interruptible);
  }

  /**
   * Internal method to speak text
   */
  private async speakText(text: string, interruptible: boolean = true): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        reject(new Error('Speech synthesis not available'));
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);

      // Configure utterance
      utterance.rate = this.config.rate;
      utterance.pitch = this.config.pitch;
      utterance.volume = this.config.volume;
      utterance.lang = this.config.language;

      // Set voice if specified
      if (this.config.voice) {
        const selectedVoice = this.availableVoices.find(
          voice => voice.name === this.config.voice || voice.voiceURI === this.config.voice
        );
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      utterance.onstart = () => {
        this.isSpeaking = true;
        this.currentUtterance = utterance;
        this.emit('speakingStart', { text, interruptible });
      };

      utterance.onend = () => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        this.emit('speakingEnd', { text });

        // Process queue
        this.processVoiceQueue();

        resolve();
      };

      utterance.onerror = (event) => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        console.error('Speech synthesis error:', event);
        this.emit('error', new Error(`Speech synthesis error: ${event.error}`));
        reject(event.error);
      };

      this.synthesis.speak(utterance);
    });
  }

  /**
   * Stop current speech
   */
  stopSpeaking(): void {
    if (!this.synthesis || !this.isSpeaking) {
      return;
    }

    this.synthesis.cancel();
    this.isSpeaking = false;
    this.currentUtterance = null;
    this.emit('speakingStopped');
  }

  /**
   * Process the voice response queue
   */
  private processVoiceQueue(): void {
    if (this.voiceQueue.length === 0 || this.isSpeaking) {
      return;
    }

    const nextResponse = this.voiceQueue.shift()!;
    this.speak(nextResponse);
  }

  /**
   * Process speech input and execute commands
   */
  private async processSpeechInput(transcript: string, confidence: number): Promise<void> {
    const normalizedInput = transcript.toLowerCase().trim();

    this.emit('speechInput', { transcript, confidence });

    // Check for voice commands
    for (const [commandName, command] of this.commands) {
      for (const pattern of command.patterns) {
        const regex = new RegExp(pattern, 'i');
        const match = normalizedInput.match(regex);

        if (match) {
          try {
            const params = match.slice(1); // Extract captured groups
            await command.handler(params);
            this.emit('commandExecuted', { command: commandName, params });
            return;
          } catch (error) {
            console.error(`Error executing command ${commandName}:`, error);
            this.emit('error', error);
          }
        }
      }
    }

    // If no command matched, emit as unhandled input
    this.emit('unhandledInput', { transcript, confidence });
  }

  /**
   * Register a voice command
   */
  registerCommand(command: VoiceCommand): void {
    this.commands.set(command.command, command);
    this.emit('commandRegistered', command);
  }

  /**
   * Unregister a voice command
   */
  unregisterCommand(commandName: string): void {
    const removed = this.commands.delete(commandName);
    if (removed) {
      this.emit('commandUnregistered', commandName);
    }
  }

  /**
   * Get all registered commands
   */
  getCommands(): VoiceCommand[] {
    return Array.from(this.commands.values());
  }

  /**
   * Set voice configuration
   */
  updateConfig(config: Partial<VoiceConfig>): void {
    this.config = { ...this.config, ...config };
    this.emit('configUpdated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): VoiceConfig {
    return { ...this.config };
  }

  /**
   * Get available voices
   */
  getAvailableVoices(): SpeechSynthesisVoice[] {
    return [...this.availableVoices];
  }

  /**
   * Check if voice features are supported
   */
  getCapabilities(): {
    speechRecognition: boolean;
    speechSynthesis: boolean;
    voiceCommands: boolean;
  } {
    return {
      speechRecognition: !!this.recognition,
      speechSynthesis: !!this.synthesis,
      voiceCommands: this.commands.size > 0
    };
  }

  /**
   * Get current status
   */
  getStatus(): {
    isListening: boolean;
    isSpeaking: boolean;
    queueLength: number;
    activeCommands: number;
  } {
    return {
      isListening: this.isListening,
      isSpeaking: this.isSpeaking,
      queueLength: this.voiceQueue.length,
      activeCommands: this.commands.size
    };
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.stopListening();
    this.stopSpeaking();

    if (this.recognition) {
      this.recognition.abort();
    }

    this.voiceQueue.length = 0;
    this.commands.clear();
    this.removeAllListeners();
  }

  /**
   * Setup default chess coaching voice commands
   */
  private setupVoiceCommands(): void {
    // Basic control commands
    this.registerCommand({
      command: 'stop',
      patterns: ['stop', 'pause', 'halt', 'quiet'],
      handler: async () => {
        this.stopSpeaking();
        this.stopListening();
      },
      description: 'Stop current speech and listening',
      examples: ['Stop', 'Pause', 'Quiet']
    });

    this.registerCommand({
      command: 'listen',
      patterns: ['listen', 'start listening', 'voice on'],
      handler: async () => {
        await this.startListening();
      },
      description: 'Start listening for voice commands',
      examples: ['Listen', 'Start listening', 'Voice on']
    });

    this.registerCommand({
      command: 'repeat',
      patterns: ['repeat', 'say again', 'what did you say'],
      handler: async () => {
        // This would need to be implemented with context from the calling component
        await this.speak({
          text: "I'm sorry, I don't have the previous response to repeat.",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Repeat the last response',
      examples: ['Repeat', 'Say again', 'What did you say']
    });

    this.registerCommand({
      command: 'help',
      patterns: ['help', 'what can you do', 'commands'],
      handler: async () => {
        const commandList = Array.from(this.commands.values())
          .map(cmd => cmd.examples[0])
          .join(', ');

        await this.speak({
          text: `Available voice commands include: ${commandList}. You can also ask me about chess positions, moves, and strategy.`,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'List available voice commands',
      examples: ['Help', 'What can you do', 'Commands']
    });

    this.registerCommand({
      command: 'volume',
      patterns: ['volume (\\w+)', 'set volume to (\\w+)', 'make it (louder|quieter)'],
      handler: async (params: string[]) => {
        const volumeCommand = params[0]?.toLowerCase();
        let newVolume = this.config.volume;

        switch (volumeCommand) {
          case 'up':
          case 'louder':
            newVolume = Math.min(1, this.config.volume + 0.2);
            break;
          case 'down':
          case 'quieter':
            newVolume = Math.max(0, this.config.volume - 0.2);
            break;
          case 'high':
            newVolume = 1;
            break;
          case 'low':
            newVolume = 0.3;
            break;
          case 'medium':
            newVolume = 0.6;
            break;
        }

        this.updateConfig({ volume: newVolume });

        await this.speak({
          text: `Volume set to ${Math.round(newVolume * 100)}%`,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Adjust voice volume',
      examples: ['Volume up', 'Make it louder', 'Set volume to high']
    });

    this.registerCommand({
      command: 'speed',
      patterns: ['speed (\\w+)', 'speak (faster|slower)', 'rate (\\w+)'],
      handler: async (params: string[]) => {
        const speedCommand = params[0]?.toLowerCase();
        let newRate = this.config.rate;

        switch (speedCommand) {
          case 'up':
          case 'faster':
            newRate = Math.min(2, this.config.rate + 0.2);
            break;
          case 'down':
          case 'slower':
            newRate = Math.max(0.5, this.config.rate - 0.2);
            break;
          case 'fast':
            newRate = 1.5;
            break;
          case 'slow':
            newRate = 0.8;
            break;
          case 'normal':
            newRate = 1;
            break;
        }

        this.updateConfig({ rate: newRate });

        await this.speak({
          text: `Speech rate adjusted`,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Adjust speech rate',
      examples: ['Speak faster', 'Speed up', 'Rate normal']
    });
  }
}

// Default configuration
export const defaultVoiceConfig: VoiceConfig = {
  language: 'en-US',
  rate: 1.0,
  pitch: 1.0,
  volume: 0.8,
  enableSpeechRecognition: true,
  enableSpeechSynthesis: true,
  autoSpeak: false,
  interruptible: true
};