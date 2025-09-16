import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import { nativeFeatures } from './NativeFeatures';

interface PerformanceMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

interface ChessBoardPerformance {
  renderTime: number;
  animationFramerate: number;
  touchResponseTime: number;
  pieceMoveDuration: number;
}

interface AppPerformance {
  startupTime: number;
  memoryUsage: number;
  cpuUsage?: number;
  networkLatency: number;
  cacheHitRate: number;
}

export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: PerformanceMetric[] = [];
  private startTimes: Map<string, number> = new Map();
  private frameCounter: number = 0;
  private lastFrameTime: number = 0;
  private deviceInfo: any = {};

  // Performance thresholds
  private readonly THRESHOLDS = {
    CHESS_BOARD_RENDER: 16.67, // 60 FPS = 16.67ms per frame
    TOUCH_RESPONSE: 100, // 100ms
    STARTUP_TIME: 3000, // 3 seconds
    MEMORY_USAGE: 150, // 150MB
    ANIMATION_FPS: 55, // Minimum acceptable FPS
  };

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  async initialize(): Promise<void> {
    try {
      // Collect device information
      this.deviceInfo = {
        brand: Device.brand,
        deviceName: Device.deviceName,
        modelName: Device.modelName,
        osName: Device.osName,
        osVersion: Device.osVersion,
        totalMemory: Device.totalMemory,
        supportedCpuArchitectures: Device.supportedCpuArchitectures,
        isDevice: Device.isDevice,
        applicationId: Application.applicationId,
        applicationName: Application.applicationName,
        nativeApplicationVersion: Application.nativeApplicationVersion,
        nativeBuildVersion: Application.nativeBuildVersion,
      };

      // Set up frame rate monitoring
      this.setupFrameRateMonitoring();

      // Track app startup
      this.startTimer('app_startup');

      console.log('Performance monitor initialized', this.deviceInfo);
    } catch (error) {
      console.error('Performance monitor initialization error:', error);
    }
  }

  // ============================================================================
  // TIMING MEASUREMENTS
  // ============================================================================

  startTimer(name: string): void {
    this.startTimes.set(name, Date.now());
  }

  endTimer(name: string, metadata?: Record<string, any>): number {
    const startTime = this.startTimes.get(name);
    if (!startTime) {
      console.warn(`Timer '${name}' was not started`);
      return 0;
    }

    const duration = Date.now() - startTime;
    this.startTimes.delete(name);

    this.recordMetric({
      id: `${name}_${Date.now()}`,
      name,
      value: duration,
      unit: 'ms',
      timestamp: Date.now(),
      metadata,
    });

    return duration;
  }

  measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    return new Promise(async (resolve, reject) => {
      this.startTimer(name);
      try {
        const result = await fn();
        this.endTimer(name);
        resolve(result);
      } catch (error) {
        this.endTimer(name, { error: error.message });
        reject(error);
      }
    });
  }

  measureSync<T>(name: string, fn: () => T): T {
    this.startTimer(name);
    try {
      const result = fn();
      this.endTimer(name);
      return result;
    } catch (error) {
      this.endTimer(name, { error: error.message });
      throw error;
    }
  }

  // ============================================================================
  // CHESS-SPECIFIC PERFORMANCE
  // ============================================================================

  async measureChessBoardPerformance(): Promise<ChessBoardPerformance> {
    // Measure chess board rendering performance
    const renderStart = Date.now();

    // Simulate chess board render measurement
    await new Promise(resolve => requestAnimationFrame(resolve));
    const renderTime = Date.now() - renderStart;

    // Get current frame rate
    const animationFramerate = this.getCurrentFrameRate();

    // Measure touch response (placeholder)
    const touchResponseTime = await this.measureTouchResponse();

    // Measure piece move animation
    const pieceMoveDuration = await this.measurePieceMoveDuration();

    const performance: ChessBoardPerformance = {
      renderTime,
      animationFramerate,
      touchResponseTime,
      pieceMoveDuration,
    };

    // Record chess performance metrics
    this.recordMetric({
      id: `chess_performance_${Date.now()}`,
      name: 'chess_board_performance',
      value: renderTime,
      unit: 'ms',
      timestamp: Date.now(),
      metadata: performance,
    });

    // Check thresholds and provide feedback
    if (renderTime > this.THRESHOLDS.CHESS_BOARD_RENDER) {
      console.warn(`Chess board render time (${renderTime}ms) exceeds threshold`);
      await nativeFeatures.provideHapticFeedback('error');
    }

    return performance;
  }

  private async measureTouchResponse(): Promise<number> {
    // In a real implementation, this would measure the time from
    // touch event to visual feedback
    return Math.random() * 50 + 50; // 50-100ms simulation
  }

  private async measurePieceMoveDuration(): Promise<number> {
    // Measure chess piece animation duration
    return Math.random() * 200 + 300; // 300-500ms simulation
  }

  // ============================================================================
  // FRAME RATE MONITORING
  // ============================================================================

  private setupFrameRateMonitoring(): void {
    const measureFrame = () => {
      const now = Date.now();
      if (this.lastFrameTime > 0) {
        const frameDuration = now - this.lastFrameTime;
        const fps = 1000 / frameDuration;

        // Record FPS every 60 frames (approximately 1 second)
        if (this.frameCounter % 60 === 0) {
          this.recordMetric({
            id: `fps_${Date.now()}`,
            name: 'frame_rate',
            value: fps,
            unit: 'fps',
            timestamp: now,
          });

          if (fps < this.THRESHOLDS.ANIMATION_FPS) {
            console.warn(`Low frame rate detected: ${fps.toFixed(1)} FPS`);
          }
        }
      }

      this.lastFrameTime = now;
      this.frameCounter++;

      requestAnimationFrame(measureFrame);
    };

    requestAnimationFrame(measureFrame);
  }

  getCurrentFrameRate(): number {
    if (this.lastFrameTime === 0) return 0;

    const now = Date.now();
    const frameDuration = now - this.lastFrameTime;
    return frameDuration > 0 ? 1000 / frameDuration : 60;
  }

  // ============================================================================
  // MEMORY & CPU MONITORING
  // ============================================================================

  async measureMemoryUsage(): Promise<number> {
    try {
      // On React Native, we can get approximate memory usage
      // This is a simplified measurement
      const memoryInfo = await this.getMemoryInfo();

      this.recordMetric({
        id: `memory_${Date.now()}`,
        name: 'memory_usage',
        value: memoryInfo.usedJSHeapSize || 0,
        unit: 'bytes',
        timestamp: Date.now(),
        metadata: memoryInfo,
      });

      const memoryMB = (memoryInfo.usedJSHeapSize || 0) / (1024 * 1024);

      if (memoryMB > this.THRESHOLDS.MEMORY_USAGE) {
        console.warn(`High memory usage: ${memoryMB.toFixed(1)} MB`);
      }

      return memoryMB;
    } catch (error) {
      console.error('Memory measurement error:', error);
      return 0;
    }
  }

  private async getMemoryInfo(): Promise<any> {
    // React Native doesn't provide direct memory API
    // In production, you might use a native module
    if (Platform.OS === 'web' && (performance as any).memory) {
      return (performance as any).memory;
    }

    return {
      usedJSHeapSize: Math.random() * 100 * 1024 * 1024, // Simulate 0-100MB
      totalJSHeapSize: 200 * 1024 * 1024, // 200MB simulation
      jsHeapSizeLimit: 500 * 1024 * 1024, // 500MB simulation
    };
  }

  // ============================================================================
  // NETWORK PERFORMANCE
  // ============================================================================

  async measureNetworkLatency(url: string = 'https://chessmind.ai/api/ping'): Promise<number> {
    try {
      const startTime = Date.now();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
        cache: 'no-cache',
      });

      clearTimeout(timeoutId);
      const latency = Date.now() - startTime;

      this.recordMetric({
        id: `network_latency_${Date.now()}`,
        name: 'network_latency',
        value: latency,
        unit: 'ms',
        timestamp: Date.now(),
        metadata: {
          url,
          status: response.status,
          ok: response.ok,
        },
      });

      return latency;
    } catch (error) {
      console.error('Network latency measurement error:', error);

      this.recordMetric({
        id: `network_error_${Date.now()}`,
        name: 'network_error',
        value: -1,
        unit: 'ms',
        timestamp: Date.now(),
        metadata: {
          error: error.message,
          url,
        },
      });

      return -1;
    }
  }

  // ============================================================================
  // PERFORMANCE REPORTS
  // ============================================================================

  getPerformanceReport(): {
    summary: AppPerformance;
    recentMetrics: PerformanceMetric[];
    deviceInfo: any;
    issues: string[];
  } {
    const now = Date.now();
    const last5Minutes = now - 5 * 60 * 1000;

    // Get recent metrics
    const recentMetrics = this.metrics.filter(m => m.timestamp >= last5Minutes);

    // Calculate summary
    const summary: AppPerformance = {
      startupTime: this.getAverageMetric('app_startup', recentMetrics),
      memoryUsage: this.getLatestMetric('memory_usage', recentMetrics),
      networkLatency: this.getAverageMetric('network_latency', recentMetrics),
      cacheHitRate: this.calculateCacheHitRate(recentMetrics),
    };

    // Identify issues
    const issues: string[] = [];

    if (summary.startupTime > this.THRESHOLDS.STARTUP_TIME) {
      issues.push(`Slow startup time: ${summary.startupTime}ms`);
    }

    if (summary.memoryUsage > this.THRESHOLDS.MEMORY_USAGE) {
      issues.push(`High memory usage: ${summary.memoryUsage.toFixed(1)}MB`);
    }

    const avgFPS = this.getAverageMetric('frame_rate', recentMetrics);
    if (avgFPS > 0 && avgFPS < this.THRESHOLDS.ANIMATION_FPS) {
      issues.push(`Low frame rate: ${avgFPS.toFixed(1)} FPS`);
    }

    return {
      summary,
      recentMetrics: recentMetrics.slice(-20), // Last 20 metrics
      deviceInfo: this.deviceInfo,
      issues,
    };
  }

  private getAverageMetric(name: string, metrics: PerformanceMetric[]): number {
    const filtered = metrics.filter(m => m.name === name && m.value >= 0);
    if (filtered.length === 0) return 0;

    const sum = filtered.reduce((acc, m) => acc + m.value, 0);
    return sum / filtered.length;
  }

  private getLatestMetric(name: string, metrics: PerformanceMetric[]): number {
    const filtered = metrics.filter(m => m.name === name && m.value >= 0);
    if (filtered.length === 0) return 0;

    return filtered[filtered.length - 1].value;
  }

  private calculateCacheHitRate(metrics: PerformanceMetric[]): number {
    // Calculate cache hit rate based on metrics
    // This is a placeholder implementation
    return Math.random() * 20 + 80; // 80-100% simulation
  }

  // ============================================================================
  // UTILITIES
  // ============================================================================

  private recordMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);

    // Keep only last 1000 metrics to prevent memory growth
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }

    // Log performance issues immediately
    if (this.isPerformanceIssue(metric)) {
      console.warn('Performance issue detected:', metric);
    }
  }

  private isPerformanceIssue(metric: PerformanceMetric): boolean {
    switch (metric.name) {
      case 'chess_board_render':
        return metric.value > this.THRESHOLDS.CHESS_BOARD_RENDER;
      case 'app_startup':
        return metric.value > this.THRESHOLDS.STARTUP_TIME;
      case 'memory_usage':
        return metric.value > this.THRESHOLDS.MEMORY_USAGE * 1024 * 1024; // Convert to bytes
      case 'frame_rate':
        return metric.value < this.THRESHOLDS.ANIMATION_FPS;
      default:
        return false;
    }
  }

  // Send performance data to analytics
  async sendPerformanceData(): Promise<void> {
    try {
      const report = this.getPerformanceReport();

      // In production, send to analytics service
      console.log('Performance report:', {
        device: this.deviceInfo.modelName,
        os: `${this.deviceInfo.osName} ${this.deviceInfo.osVersion}`,
        summary: report.summary,
        issuesCount: report.issues.length,
      });

      // Send to your analytics service
      // await analyticsService.track('mobile_performance', report);
    } catch (error) {
      console.error('Send performance data error:', error);
    }
  }

  // Clear old metrics
  clearMetrics(): void {
    this.metrics = [];
    this.startTimes.clear();
    console.log('Performance metrics cleared');
  }
}

// Export singleton instance
export const performanceMonitor = PerformanceMonitor.getInstance();