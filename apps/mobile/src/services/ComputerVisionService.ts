import { Camera } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as MediaLibrary from 'expo-media-library';
import { ChessEngineService } from '@chessmind/chess-engine';

export interface BoardDetectionResult {
  success: boolean;
  fen?: string;
  confidence: number;
  boardCorners?: { x: number; y: number }[];
  pieces?: DetectedPiece[];
  error?: string;
  processingTime: number;
}

export interface DetectedPiece {
  square: string;
  piece: string;
  confidence: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface CameraConfig {
  resolution: 'low' | 'medium' | 'high';
  quality: number;
  flashMode: 'on' | 'off' | 'auto';
  focusMode: 'on' | 'off';
  whiteBalance: 'auto' | 'sunny' | 'cloudy' | 'shadow' | 'fluorescent' | 'incandescent';
  enableStabilization: boolean;
}

export interface AnalysisOptions {
  enhanceContrast: boolean;
  correctPerspective: boolean;
  filterNoise: boolean;
  multipleAngles: boolean;
  confidenceThreshold: number;
}

export class ComputerVisionService {
  private static instance: ComputerVisionService | null = null;
  private cameraRef: Camera | null = null;
  private isProcessing = false;
  private detectionCallbacks: ((result: BoardDetectionResult) => void)[] = [];
  private config: CameraConfig;
  private analysisOptions: AnalysisOptions;

  private constructor() {
    this.config = {
      resolution: 'high',
      quality: 0.8,
      flashMode: 'off',
      focusMode: 'on',
      whiteBalance: 'auto',
      enableStabilization: true,
    };

    this.analysisOptions = {
      enhanceContrast: true,
      correctPerspective: true,
      filterNoise: true,
      multipleAngles: false,
      confidenceThreshold: 0.7,
    };
  }

  static getInstance(): ComputerVisionService {
    if (!ComputerVisionService.instance) {
      ComputerVisionService.instance = new ComputerVisionService();
    }
    return ComputerVisionService.instance;
  }

  // Configuration methods
  updateConfig(updates: Partial<CameraConfig>) {
    this.config = { ...this.config, ...updates };
  }

  updateAnalysisOptions(updates: Partial<AnalysisOptions>) {
    this.analysisOptions = { ...this.analysisOptions, ...updates };
  }

  setCameraRef(ref: Camera | null) {
    this.cameraRef = ref;
  }

  // Permission handling
  async requestPermissions(): Promise<boolean> {
    try {
      const cameraPermission = await Camera.requestCameraPermissionsAsync();
      const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();

      return cameraPermission.status === 'granted' && mediaLibraryPermission.status === 'granted';
    } catch (error) {
      console.error('Failed to request permissions:', error);
      return false;
    }
  }

  async checkPermissions(): Promise<{
    camera: boolean;
    mediaLibrary: boolean;
  }> {
    try {
      const cameraStatus = await Camera.getCameraPermissionsAsync();
      const mediaLibraryStatus = await MediaLibrary.getPermissionsAsync();

      return {
        camera: cameraStatus.status === 'granted',
        mediaLibrary: mediaLibraryStatus.status === 'granted',
      };
    } catch (error) {
      console.error('Failed to check permissions:', error);
      return { camera: false, mediaLibrary: false };
    }
  }

  // Board detection methods
  async captureAndAnalyze(saveToLibrary = false): Promise<BoardDetectionResult> {
    if (!this.cameraRef) {
      return {
        success: false,
        confidence: 0,
        error: 'Camera not initialized',
        processingTime: 0,
      };
    }

    if (this.isProcessing) {
      return {
        success: false,
        confidence: 0,
        error: 'Already processing image',
        processingTime: 0,
      };
    }

    const startTime = Date.now();

    try {
      this.isProcessing = true;

      // Capture photo
      const photo = await this.cameraRef.takePictureAsync({
        quality: this.config.quality,
        base64: false,
        skipProcessing: false,
      });

      // Save to media library if requested
      if (saveToLibrary) {
        await MediaLibrary.saveToLibraryAsync(photo.uri);
      }

      // Process the image
      const result = await this.analyzeImage(photo.uri);

      result.processingTime = Date.now() - startTime;

      // Trigger callbacks
      this.detectionCallbacks.forEach(callback => callback(result));

      return result;

    } catch (error) {
      console.error('Failed to capture and analyze:', error);
      return {
        success: false,
        confidence: 0,
        error: (error as Error).message,
        processingTime: Date.now() - startTime,
      };
    } finally {
      this.isProcessing = false;
    }
  }

  async analyzeImage(imageUri: string): Promise<BoardDetectionResult> {
    try {
      // Preprocess the image
      const processedImage = await this.preprocessImage(imageUri);

      // Detect board corners
      const boardCorners = await this.detectBoardCorners(processedImage.uri);

      if (!boardCorners) {
        return {
          success: false,
          confidence: 0,
          error: 'Could not detect chessboard',
          processingTime: 0,
        };
      }

      // Extract and correct perspective
      const correctedBoard = await this.correctPerspective(processedImage.uri, boardCorners);

      // Segment squares
      const squares = await this.segmentSquares(correctedBoard.uri);

      // Classify pieces
      const pieces = await this.classifyPieces(squares);

      // Convert to FEN
      const fen = this.piecesToFen(pieces);

      // Calculate overall confidence
      const confidence = this.calculateConfidence(pieces);

      // Validate the position
      const isValid = await this.validatePosition(fen);

      return {
        success: isValid && confidence >= this.analysisOptions.confidenceThreshold,
        fen: isValid ? fen : undefined,
        confidence,
        boardCorners,
        pieces,
        processingTime: 0, // Will be set by caller
      };

    } catch (error) {
      console.error('Failed to analyze image:', error);
      return {
        success: false,
        confidence: 0,
        error: (error as Error).message,
        processingTime: 0,
      };
    }
  }

  private async preprocessImage(imageUri: string): Promise<{ uri: string }> {
    try {
      const actions: ImageManipulator.Action[] = [];

      // Resize for consistent processing
      actions.push({
        resize: { width: 800 } // Maintain aspect ratio
      });

      // Enhance contrast if enabled
      if (this.analysisOptions.enhanceContrast) {
        // Note: expo-image-manipulator doesn't have direct contrast adjustment
        // This would typically be done with a more advanced image processing library
      }

      // Apply transformations
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        actions,
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      return result;
    } catch (error) {
      console.error('Failed to preprocess image:', error);
      throw error;
    }
  }

  private async detectBoardCorners(imageUri: string): Promise<{ x: number; y: number }[] | null> {
    try {
      // In a real implementation, this would use OpenCV or similar
      // For now, we'll simulate corner detection

      // This is a placeholder - real corner detection would:
      // 1. Convert to grayscale
      // 2. Apply edge detection (Canny)
      // 3. Find contours
      // 4. Filter for square-like shapes
      // 5. Find the largest quadrilateral
      // 6. Return the four corners

      // Mock corners for demonstration
      return [
        { x: 100, y: 100 }, // Top-left
        { x: 700, y: 100 }, // Top-right
        { x: 700, y: 700 }, // Bottom-right
        { x: 100, y: 700 }, // Bottom-left
      ];
    } catch (error) {
      console.error('Failed to detect board corners:', error);
      return null;
    }
  }

  private async correctPerspective(
    imageUri: string,
    corners: { x: number; y: number }[]
  ): Promise<{ uri: string }> {
    try {
      if (!this.analysisOptions.correctPerspective) {
        return { uri: imageUri };
      }

      // In a real implementation, this would apply perspective transformation
      // using the detected corners to create a square, top-down view of the board

      // For now, just return the original image
      return { uri: imageUri };
    } catch (error) {
      console.error('Failed to correct perspective:', error);
      throw error;
    }
  }

  private async segmentSquares(imageUri: string): Promise<{ square: string; imageData: string }[]> {
    try {
      // In a real implementation, this would:
      // 1. Divide the board image into 8x8 grid
      // 2. Extract each square as a separate image
      // 3. Return array of square images with their chess notation (a1, a2, etc.)

      const squares: { square: string; imageData: string }[] = [];

      // Generate square labels
      for (let rank = 1; rank <= 8; rank++) {
        for (let file = 0; file < 8; file++) {
          const square = String.fromCharCode(97 + file) + rank; // a1, b1, etc.
          squares.push({
            square,
            imageData: imageUri, // In real implementation, this would be the cropped square
          });
        }
      }

      return squares;
    } catch (error) {
      console.error('Failed to segment squares:', error);
      throw error;
    }
  }

  private async classifyPieces(squares: { square: string; imageData: string }[]): Promise<DetectedPiece[]> {
    try {
      // In a real implementation, this would use a trained ML model
      // to classify each square as empty or containing a specific piece

      const pieces: DetectedPiece[] = [];

      // Mock some pieces for demonstration
      const mockPieces = [
        { square: 'a1', piece: 'R', confidence: 0.95 },
        { square: 'b1', piece: 'N', confidence: 0.92 },
        { square: 'c1', piece: 'B', confidence: 0.88 },
        { square: 'd1', piece: 'Q', confidence: 0.94 },
        { square: 'e1', piece: 'K', confidence: 0.96 },
        { square: 'f1', piece: 'B', confidence: 0.90 },
        { square: 'g1', piece: 'N', confidence: 0.93 },
        { square: 'h1', piece: 'R', confidence: 0.91 },
      ];

      for (const mockPiece of mockPieces) {
        pieces.push({
          square: mockPiece.square,
          piece: mockPiece.piece,
          confidence: mockPiece.confidence,
          boundingBox: {
            x: 0,
            y: 0,
            width: 100,
            height: 100,
          },
        });
      }

      return pieces;
    } catch (error) {
      console.error('Failed to classify pieces:', error);
      throw error;
    }
  }

  private piecesToFen(pieces: DetectedPiece[]): string {
    try {
      // Create an 8x8 board representation
      const board: (string | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));

      // Place pieces on the board
      for (const piece of pieces) {
        const file = piece.square.charCodeAt(0) - 97; // a=0, b=1, etc.
        const rank = parseInt(piece.square[1]) - 1;   // 1=0, 2=1, etc.

        if (file >= 0 && file < 8 && rank >= 0 && rank < 8) {
          board[7 - rank][file] = piece.piece; // FEN uses rank 8 at top
        }
      }

      // Convert to FEN notation
      let fen = '';
      for (let rank = 0; rank < 8; rank++) {
        let emptyCount = 0;
        let rankString = '';

        for (let file = 0; file < 8; file++) {
          const piece = board[rank][file];

          if (piece) {
            if (emptyCount > 0) {
              rankString += emptyCount.toString();
              emptyCount = 0;
            }
            rankString += piece;
          } else {
            emptyCount++;
          }
        }

        if (emptyCount > 0) {
          rankString += emptyCount.toString();
        }

        fen += rankString;
        if (rank < 7) fen += '/';
      }

      // Add default game state info
      fen += ' w KQkq - 0 1';

      return fen;
    } catch (error) {
      console.error('Failed to convert pieces to FEN:', error);
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; // Starting position
    }
  }

  private calculateConfidence(pieces: DetectedPiece[]): number {
    if (pieces.length === 0) return 0;

    const totalConfidence = pieces.reduce((sum, piece) => sum + piece.confidence, 0);
    return totalConfidence / pieces.length;
  }

  private async validatePosition(fen: string): Promise<boolean> {
    try {
      // Use chess engine to validate if the FEN represents a legal position
      const engine = new ChessEngineService();
      return engine.validateFen(fen);
    } catch (error) {
      console.error('Failed to validate position:', error);
      return false;
    }
  }

  // Real-time detection methods
  async startRealtimeDetection(intervalMs = 2000): Promise<void> {
    // This would implement continuous board detection
    // Useful for live game analysis
  }

  async stopRealtimeDetection(): Promise<void> {
    // Stop continuous detection
  }

  // Utility methods
  async enhanceImageForAnalysis(imageUri: string): Promise<string> {
    try {
      const actions: ImageManipulator.Action[] = [];

      // Apply noise reduction, contrast enhancement, etc.
      // This would use more advanced image processing in a real implementation

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        actions,
        { compress: 1.0, format: ImageManipulator.SaveFormat.JPEG }
      );

      return result.uri;
    } catch (error) {
      console.error('Failed to enhance image:', error);
      return imageUri;
    }
  }

  async saveAnalysisResult(result: BoardDetectionResult, originalImageUri: string): Promise<void> {
    try {
      // Save analysis results to device storage for debugging/improvement
      const analysisData = {
        timestamp: new Date().toISOString(),
        result,
        config: this.config,
        analysisOptions: this.analysisOptions,
      };

      const fileName = `analysis_${Date.now()}.json`;
      const filePath = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(analysisData, null, 2));

      console.log('Analysis result saved to:', filePath);
    } catch (error) {
      console.error('Failed to save analysis result:', error);
    }
  }

  // Callback registration
  onDetection(callback: (result: BoardDetectionResult) => void) {
    this.detectionCallbacks.push(callback);
  }

  removeDetectionCallback(callback: (result: BoardDetectionResult) => void) {
    const index = this.detectionCallbacks.indexOf(callback);
    if (index > -1) {
      this.detectionCallbacks.splice(index, 1);
    }
  }

  // Status methods
  isCurrentlyProcessing(): boolean {
    return this.isProcessing;
  }

  getConfig(): CameraConfig {
    return { ...this.config };
  }

  getAnalysisOptions(): AnalysisOptions {
    return { ...this.analysisOptions };
  }

  // Cleanup
  destroy() {
    this.detectionCallbacks = [];
    this.cameraRef = null;
    ComputerVisionService.instance = null;
  }
}