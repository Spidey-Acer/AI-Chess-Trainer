import OpenAI from "openai";

export interface WhisperConfig {
  apiKey: string;
  model: "whisper-1";
  language?: string;
  prompt?: string;
  temperature?: number;
  responseFormat?: "json" | "text" | "srt" | "verbose_json" | "vtt";
}

export interface AudioChunk {
  data: ArrayBuffer;
  mimeType: string;
  timestamp: number;
  duration: number;
}

export interface TranscriptionResult {
  text: string;
  confidence?: number;
  language?: string;
  segments?: Array<{
    start: number;
    end: number;
    text: string;
  }>;
  words?: Array<{
    word: string;
    start: number;
    end: number;
  }>;
}

export interface WhisperFallbackConfig {
  enableFallback: boolean;
  fallbackThreshold: number; // Confidence threshold below which to use Whisper
  maxAudioDuration: number; // Maximum audio length in seconds
  chunkSize: number; // Audio chunk size in bytes
  retryAttempts: number;
  timeout: number;
}

export class WhisperIntegration {
  private openai: OpenAI;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private isRecording = false;
  private recordingStartTime = 0;

  constructor(
    private config: WhisperConfig,
    private fallbackConfig: WhisperFallbackConfig
  ) {
    this.openai = new OpenAI({
      apiKey: config.apiKey,
      dangerouslyAllowBrowser: true // Only for client-side usage
    });
  }

  /**
   * Start recording audio for transcription
   */
  async startRecording(): Promise<void> {
    if (this.isRecording) {
      throw new Error("Recording already in progress");
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
      throw new Error("MediaDevices API not available");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000, // Optimal for Whisper
          channelCount: 1 // Mono audio
        }
      });

      // Use appropriate MIME type based on browser support
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];

      let mimeType = '';
      if (typeof MediaRecorder !== 'undefined') {
        for (const type of mimeTypes) {
          if (MediaRecorder.isTypeSupported(type)) {
            mimeType = type;
            break;
          }
        }
      }

      if (!mimeType) {
        throw new Error("No supported audio MIME type found");
      }

      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 128000
      });

      this.audioChunks = [];
      this.recordingStartTime = Date.now();

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstart = () => {
        this.isRecording = true;
      };

      this.mediaRecorder.onstop = () => {
        this.isRecording = false;
        stream.getTracks().forEach(track => track.stop());
      };

      this.mediaRecorder.start(1000); // Collect data every second

      // Auto-stop recording after max duration
      setTimeout(() => {
        if (this.isRecording) {
          this.stopRecording();
        }
      }, this.fallbackConfig.maxAudioDuration * 1000);

    } catch (error) {
      console.error("Error starting recording:", error);
      throw new Error(`Failed to start recording: ${error}`);
    }
  }

  /**
   * Stop recording and return audio blob
   */
  async stopRecording(): Promise<Blob | null> {
    if (!this.isRecording || !this.mediaRecorder) {
      return null;
    }

    return new Promise((resolve) => {
      this.mediaRecorder!.onstop = () => {
        this.isRecording = false;

        if (this.audioChunks.length === 0) {
          resolve(null);
          return;
        }

        const audioBlob = new Blob(this.audioChunks, {
          type: this.mediaRecorder!.mimeType
        });

        this.audioChunks = [];
        resolve(audioBlob);
      };

      this.mediaRecorder!.stop();
    });
  }

  /**
   * Transcribe audio using OpenAI Whisper API
   */
  async transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
    if (audioBlob.size === 0) {
      throw new Error("Empty audio blob");
    }

    // Check file size (Whisper has a 25MB limit)
    const maxSize = 25 * 1024 * 1024; // 25MB
    if (audioBlob.size > maxSize) {
      throw new Error(`Audio file too large: ${audioBlob.size} bytes (max: ${maxSize})`);
    }

    try {
      // Convert blob to file for API
      const audioFile = new File([audioBlob], "audio.webm", {
        type: audioBlob.type
      });

      const transcription = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: this.config.model,
        language: this.config.language,
        prompt: this.config.prompt,
        temperature: this.config.temperature,
        response_format: this.config.responseFormat || "json"
      });

      // Handle different response formats
      if (typeof transcription === "string") {
        return { text: transcription };
      }

      // For JSON response format
      return {
        text: (transcription as any).text || "",
        language: (transcription as any).language,
        segments: (transcription as any).segments,
        words: (transcription as any).words
      };

    } catch (error) {
      console.error("Whisper transcription error:", error);
      throw new Error(`Transcription failed: ${error}`);
    }
  }

  /**
   * Transcribe audio with retry logic
   */
  async transcribeWithRetry(audioBlob: Blob): Promise<TranscriptionResult> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.fallbackConfig.retryAttempts; attempt++) {
      try {
        const result = await Promise.race([
          this.transcribeAudio(audioBlob),
          this.timeout(this.fallbackConfig.timeout)
        ]);

        return result;
      } catch (error) {
        lastError = error as Error;
        console.warn(`Transcription attempt ${attempt} failed:`, error);

        if (attempt < this.fallbackConfig.retryAttempts) {
          // Wait before retrying (exponential backoff)
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error("All transcription attempts failed");
  }

  /**
   * Process audio in chunks for long recordings
   */
  async transcribeInChunks(audioBlob: Blob): Promise<TranscriptionResult> {
    // If audio is small enough, transcribe directly
    const maxChunkSize = 20 * 1024 * 1024; // 20MB to leave room for encoding overhead
    if (audioBlob.size <= maxChunkSize) {
      return this.transcribeWithRetry(audioBlob);
    }

    // For larger files, we'd need to split them
    // This is complex for audio files and may require additional libraries
    throw new Error("Audio file too large for chunked processing");
  }

  /**
   * Check if Web Speech API confidence is below threshold
   */
  shouldUseFallback(webSpeechConfidence?: number): boolean {
    if (!this.fallbackConfig.enableFallback) {
      return false;
    }

    if (webSpeechConfidence === undefined) {
      return true; // Use fallback if no confidence score
    }

    return webSpeechConfidence < this.fallbackConfig.fallbackThreshold;
  }

  /**
   * Convert audio format if needed
   */
  async convertAudioFormat(audioBlob: Blob, targetFormat: string): Promise<Blob> {
    // For client-side audio conversion, we'd typically use the Web Audio API
    // This is a simplified placeholder - real implementation would be more complex

    if (audioBlob.type.includes(targetFormat)) {
      return audioBlob; // Already in target format
    }

    // Basic conversion using AudioContext (limited format support)
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const audioContext = new AudioContext();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      // This is a simplified conversion - real implementation would need
      // more sophisticated audio processing
      return audioBlob; // Return original for now
    } catch (error) {
      console.warn("Audio format conversion failed:", error);
      return audioBlob; // Return original on failure
    }
  }

  /**
   * Validate audio quality
   */
  async validateAudioQuality(audioBlob: Blob): Promise<{
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  }> {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // Check file size
    if (audioBlob.size < 1000) {
      issues.push("Audio too short");
      suggestions.push("Speak for at least 1 second");
    }

    if (audioBlob.size > 25 * 1024 * 1024) {
      issues.push("Audio too large");
      suggestions.push("Keep recordings under 25MB");
    }

    // Check duration estimate
    const estimatedDuration = this.estimateAudioDuration(audioBlob);
    if (estimatedDuration < 0.5) {
      issues.push("Recording too brief");
      suggestions.push("Speak more clearly and for longer");
    }

    if (estimatedDuration > this.fallbackConfig.maxAudioDuration) {
      issues.push("Recording too long");
      suggestions.push(`Keep recordings under ${this.fallbackConfig.maxAudioDuration} seconds`);
    }

    return {
      isValid: issues.length === 0,
      issues,
      suggestions
    };
  }

  /**
   * Estimate audio duration from blob size
   */
  private estimateAudioDuration(audioBlob: Blob): number {
    // Rough estimate based on typical bitrates
    // This is approximate - real duration would require audio analysis
    const estimatedBitrate = 128000; // 128 kbps
    const bytesPerSecond = estimatedBitrate / 8;
    return audioBlob.size / bytesPerSecond;
  }

  /**
   * Get recording status
   */
  getRecordingStatus(): {
    isRecording: boolean;
    duration: number;
    chunksCollected: number;
  } {
    return {
      isRecording: this.isRecording,
      duration: this.isRecording ? (Date.now() - this.recordingStartTime) / 1000 : 0,
      chunksCollected: this.audioChunks.length
    };
  }

  /**
   * Get supported audio formats
   */
  getSupportedFormats(): string[] {
    const formats = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/wav'
    ];

    if (typeof MediaRecorder === 'undefined') {
      return [];
    }

    return formats.filter(format => MediaRecorder.isTypeSupported(format));
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.isRecording) {
      this.stopRecording();
    }

    this.audioChunks = [];
    this.mediaRecorder = null;
  }

  private async timeout(ms: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Operation timed out")), ms);
    });
  }
}

// Chess-specific Whisper integration
export class ChessWhisperIntegration extends WhisperIntegration {
  constructor(config: WhisperConfig, fallbackConfig: WhisperFallbackConfig) {
    // Chess-specific prompt to improve transcription accuracy
    const chessPrompt = `
      This is a chess game transcript. Common chess terms include:
      pieces: king, queen, rook, bishop, knight, pawn
      squares: a1 through h8, files a-h, ranks 1-8
      moves: castle, capture, check, checkmate, en passant, promotion
      notation: algebraic notation like e4, Nf3, Qxd4, O-O, O-O-O
    `.trim();

    super({
      ...config,
      prompt: config.prompt || chessPrompt
    }, fallbackConfig);
  }

  /**
   * Post-process transcription for chess context
   */
  async transcribeChessAudio(audioBlob: Blob): Promise<TranscriptionResult & {
    chessTerms: string[];
    possibleMoves: string[];
    confidence: number;
  }> {
    const result = await this.transcribeWithRetry(audioBlob);

    // Extract chess terms and possible moves
    const chessTerms = this.extractChessTerms(result.text);
    const possibleMoves = this.extractPossibleMoves(result.text);
    const confidence = this.calculateChessConfidence(result.text, chessTerms);

    return {
      ...result,
      chessTerms,
      possibleMoves,
      confidence
    };
  }

  private extractChessTerms(text: string): string[] {
    const chessTerms = [
      'king', 'queen', 'rook', 'bishop', 'knight', 'pawn',
      'castle', 'capture', 'check', 'checkmate', 'stalemate',
      'fork', 'pin', 'skewer', 'tactics', 'strategy', 'opening',
      'middlegame', 'endgame', 'development', 'center'
    ];

    const foundTerms: string[] = [];
    const lowerText = text.toLowerCase();

    for (const term of chessTerms) {
      if (lowerText.includes(term)) {
        foundTerms.push(term);
      }
    }

    return foundTerms;
  }

  private extractPossibleMoves(text: string): string[] {
    const movePatterns = [
      /\b[a-h][1-8]\b/g, // Square notation
      /\b[KQRBN][a-h][1-8]\b/g, // Piece + square
      /\bO-O(-O)?\b/g, // Castling
      /\b[a-h]x[a-h][1-8]\b/g // Captures
    ];

    const moves: string[] = [];

    for (const pattern of movePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        moves.push(...matches);
      }
    }

    return [...new Set(moves)]; // Remove duplicates
  }

  private calculateChessConfidence(text: string, chessTerms: string[]): number {
    // Calculate confidence based on chess terminology density
    const words = text.split(/\s+/).length;
    const chessWordRatio = chessTerms.length / Math.max(words, 1);

    // Base confidence + bonus for chess terms
    return Math.min(0.95, 0.5 + (chessWordRatio * 2));
  }
}

// Default configurations
export const defaultWhisperConfig: WhisperConfig = {
  apiKey: "", // Must be provided
  model: "whisper-1",
  language: "en",
  temperature: 0,
  responseFormat: "json"
};

export const defaultWhisperFallbackConfig: WhisperFallbackConfig = {
  enableFallback: true,
  fallbackThreshold: 0.7,
  maxAudioDuration: 30, // 30 seconds
  chunkSize: 1024 * 1024, // 1MB
  retryAttempts: 3,
  timeout: 30000 // 30 seconds
};