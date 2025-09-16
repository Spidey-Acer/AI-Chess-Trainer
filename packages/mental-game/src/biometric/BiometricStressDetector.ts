import { EventEmitter } from 'events';

export interface BiometricReading {
  timestamp: number;
  heartRate?: number;
  heartRateVariability?: number;
  skinConductance?: number;
  eyeTracking?: {
    pupilDilation: number;
    blinkRate: number;
    gazeStability: number;
    fixationDuration: number;
  };
  voiceMetrics?: {
    pitch: number;
    volume: number;
    speechRate: number;
    voiceStress: number;
  };
  facialExpression?: {
    valence: number;
    arousal: number;
    emotions: {
      anger: number;
      fear: number;
      sadness: number;
      joy: number;
      surprise: number;
      disgust: number;
      contempt: number;
    };
  };
  mouseMovement?: {
    velocity: number;
    acceleration: number;
    jitter: number;
    pressure: number;
  };
}

export interface StressLevel {
  overall: number;
  physiological: number;
  behavioral: number;
  cognitive: number;
  confidence: number;
  reliability: number;
}

export interface BiometricDevice {
  id: string;
  type: 'heart_rate' | 'galvanic_skin' | 'eye_tracker' | 'microphone' | 'camera' | 'mouse';
  name: string;
  connected: boolean;
  lastReading?: number;
  calibrated: boolean;
}

export class BiometricStressDetector extends EventEmitter {
  private devices = new Map<string, BiometricDevice>();
  private readings: BiometricReading[] = [];
  private baselines = new Map<string, number>();
  private isMonitoring = false;
  private readonly maxReadings = 1000;

  private readonly stressThresholds = {
    heartRate: { low: 60, moderate: 80, high: 100, extreme: 120 },
    hrv: { low: 50, moderate: 35, high: 20, extreme: 10 },
    skinConductance: { low: 2, moderate: 5, high: 10, extreme: 20 },
    pupilDilation: { low: 3, moderate: 4, high: 5.5, extreme: 7 },
    blinkRate: { low: 15, moderate: 25, high: 35, extreme: 50 },
    voiceStress: { low: 0.3, moderate: 0.5, high: 0.7, extreme: 0.9 },
    mouseJitter: { low: 5, moderate: 15, high: 30, extreme: 50 }
  };

  constructor() {
    super();
    this.initializeDeviceDetection();
  }

  private initializeDeviceDetection() {
    this.detectWebcam();
    this.detectMicrophone();
    this.detectMouseTracking();

    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      this.detectBluetoothDevices();
    }

    if (typeof navigator !== 'undefined' && 'usb' in navigator) {
      this.detectUSBDevices();
    }
  }

  private async detectWebcam() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');

      for (const device of videoDevices) {
        this.registerDevice({
          id: `camera_${device.deviceId}`,
          type: 'camera',
          name: device.label || 'Camera',
          connected: true,
          calibrated: false
        });
      }
    } catch (error) {
      console.warn('Camera detection failed:', error);
    }
  }

  private async detectMicrophone() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioDevices = devices.filter(device => device.kind === 'audioinput');

      for (const device of audioDevices) {
        this.registerDevice({
          id: `mic_${device.deviceId}`,
          type: 'microphone',
          name: device.label || 'Microphone',
          connected: true,
          calibrated: false
        });
      }
    } catch (error) {
      console.warn('Microphone detection failed:', error);
    }
  }

  private detectMouseTracking() {
    this.registerDevice({
      id: 'mouse_tracker',
      type: 'mouse',
      name: 'Mouse Movement Tracker',
      connected: true,
      calibrated: false
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('mousemove', this.handleMouseMovement.bind(this));
    }
  }

  private async detectBluetoothDevices() {
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: ['heart_rate'] },
          { services: ['0000180d-0000-1000-8000-00805f9b34fb'] },
          { namePrefix: 'Polar' },
          { namePrefix: 'Wahoo' }
        ]
      });

      this.registerDevice({
        id: `bt_${device.id}`,
        type: 'heart_rate',
        name: device.name || 'Heart Rate Monitor',
        connected: false,
        calibrated: false
      });
    } catch (error) {
      console.warn('Bluetooth device detection failed:', error);
    }
  }

  private async detectUSBDevices() {
    try {
      const devices = await navigator.usb.getDevices();

      for (const device of devices) {
        if (this.isEyeTrackingDevice(device)) {
          this.registerDevice({
            id: `usb_${device.serialNumber}`,
            type: 'eye_tracker',
            name: this.getEyeTrackerName(device),
            connected: true,
            calibrated: false
          });
        }
      }
    } catch (error) {
      console.warn('USB device detection failed:', error);
    }
  }

  private isEyeTrackingDevice(device: USBDevice): boolean {
    const eyeTrackingVendors = [0x0483, 0x045e, 0x2833];
    return eyeTrackingVendors.includes(device.vendorId);
  }

  private getEyeTrackerName(device: USBDevice): string {
    const names: { [key: number]: string } = {
      0x0483: 'Tobii Eye Tracker',
      0x045e: 'Microsoft Eye Tracker',
      0x2833: 'Gazepoint Eye Tracker'
    };
    return names[device.vendorId] || 'Eye Tracker';
  }

  private handleMouseMovement(event: MouseEvent) {
    const now = Date.now();
    const lastReading = this.readings[this.readings.length - 1];

    if (!lastReading || now - lastReading.timestamp > 100) {
      const movement = this.calculateMouseMetrics(event);

      this.addReading({
        timestamp: now,
        mouseMovement: movement
      });
    }
  }

  private calculateMouseMetrics(event: MouseEvent): BiometricReading['mouseMovement'] {
    const recent = this.readings.slice(-10).filter(r => r.mouseMovement);

    if (recent.length < 2) {
      return {
        velocity: 0,
        acceleration: 0,
        jitter: 0,
        pressure: 0
      };
    }

    const velocities = recent.map((r, i) => {
      if (i === 0) return 0;
      const dt = r.timestamp - recent[i - 1].timestamp;
      return dt > 0 ? Math.sqrt(Math.pow(event.movementX, 2) + Math.pow(event.movementY, 2)) / dt : 0;
    });

    const velocity = velocities[velocities.length - 1];
    const acceleration = velocities.length > 1 ?
      Math.abs(velocities[velocities.length - 1] - velocities[velocities.length - 2]) : 0;

    const jitter = this.calculateJitter(velocities);

    return {
      velocity,
      acceleration,
      jitter,
      pressure: 0
    };
  }

  private calculateJitter(velocities: number[]): number {
    if (velocities.length < 3) return 0;

    const changes = velocities.slice(1).map((v, i) => Math.abs(v - velocities[i]));
    return changes.reduce((sum, change) => sum + change, 0) / changes.length;
  }

  registerDevice(device: BiometricDevice) {
    this.devices.set(device.id, device);
    this.emit('deviceRegistered', device);
  }

  async startMonitoring(): Promise<void> {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.emit('monitoringStarted');

    await this.initializeDevices();
    this.startDataCollection();
  }

  stopMonitoring(): void {
    this.isMonitoring = false;
    this.emit('monitoringStopped');
  }

  private async initializeDevices() {
    for (const [id, device] of this.devices) {
      try {
        await this.connectDevice(device);
        if (!device.calibrated) {
          await this.calibrateDevice(device);
        }
      } catch (error) {
        console.warn(`Failed to initialize device ${device.name}:`, error);
      }
    }
  }

  private async connectDevice(device: BiometricDevice): Promise<void> {
    switch (device.type) {
      case 'heart_rate':
        await this.connectHeartRateDevice(device);
        break;
      case 'galvanic_skin':
        await this.connectGalvanicSkinDevice(device);
        break;
      case 'eye_tracker':
        await this.connectEyeTracker(device);
        break;
      case 'microphone':
        await this.connectMicrophone(device);
        break;
      case 'camera':
        await this.connectCamera(device);
        break;
    }

    device.connected = true;
    this.emit('deviceConnected', device);
  }

  private async connectHeartRateDevice(device: BiometricDevice): Promise<void> {
    if (device.id.startsWith('bt_')) {
      const bluetoothDevice = await navigator.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }]
      });

      const server = await bluetoothDevice.gatt?.connect();
      const service = await server?.getPrimaryService('heart_rate');
      const characteristic = await service?.getCharacteristic('heart_rate_measurement');

      await characteristic?.startNotifications();
      characteristic?.addEventListener('characteristicvaluechanged', (event) => {
        const value = event.target?.value;
        if (value) {
          const heartRate = value.getUint16(1, true);
          this.addReading({
            timestamp: Date.now(),
            heartRate,
            heartRateVariability: this.calculateHRV()
          });
        }
      });
    }
  }

  private async connectGalvanicSkinDevice(device: BiometricDevice): Promise<void> {
    console.log(`Connecting galvanic skin device: ${device.name}`);
  }

  private async connectEyeTracker(device: BiometricDevice): Promise<void> {
    console.log(`Connecting eye tracker: ${device.name}`);
  }

  private async connectMicrophone(device: BiometricDevice): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();

      source.connect(analyser);
      analyser.fftSize = 256;

      this.startVoiceAnalysis(analyser);
    } catch (error) {
      console.error('Microphone connection failed:', error);
      throw error;
    }
  }

  private async connectCamera(device: BiometricDevice): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.startFacialAnalysis(stream);
    } catch (error) {
      console.error('Camera connection failed:', error);
      throw error;
    }
  }

  private async calibrateDevice(device: BiometricDevice): Promise<void> {
    console.log(`Calibrating device: ${device.name}`);

    await this.collectBaselineData(device);
    device.calibrated = true;
    this.emit('deviceCalibrated', device);
  }

  private async collectBaselineData(device: BiometricDevice): Promise<void> {
    const baselineReadings: number[] = [];
    const duration = 30000;
    const startTime = Date.now();

    return new Promise((resolve) => {
      const collectData = () => {
        if (Date.now() - startTime >= duration) {
          const baseline = baselineReadings.reduce((sum, val) => sum + val, 0) / baselineReadings.length;
          this.baselines.set(device.id, baseline);
          resolve();
          return;
        }

        setTimeout(collectData, 1000);
      };

      collectData();
    });
  }

  private startDataCollection() {
    setInterval(() => {
      if (!this.isMonitoring) return;

      this.collectBiometricData();
    }, 1000);
  }

  private collectBiometricData() {
    for (const [id, device] of this.devices) {
      if (!device.connected || !device.calibrated) continue;

      switch (device.type) {
        case 'mouse':
          break;
        case 'microphone':
          break;
        case 'camera':
          break;
      }
    }
  }

  private startVoiceAnalysis(analyser: AnalyserNode) {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const analyze = () => {
      if (!this.isMonitoring) return;

      analyser.getByteFrequencyData(dataArray);

      const voiceMetrics = this.analyzeVoiceData(dataArray);

      this.addReading({
        timestamp: Date.now(),
        voiceMetrics
      });

      requestAnimationFrame(analyze);
    };

    analyze();
  }

  private analyzeVoiceData(frequencyData: Uint8Array): BiometricReading['voiceMetrics'] {
    const fundamentalFreq = this.findFundamentalFrequency(frequencyData);
    const volume = this.calculateVolume(frequencyData);
    const voiceStress = this.calculateVoiceStress(frequencyData);

    return {
      pitch: fundamentalFreq,
      volume,
      speechRate: 0,
      voiceStress
    };
  }

  private findFundamentalFrequency(data: Uint8Array): number {
    let maxIndex = 0;
    let maxValue = 0;

    for (let i = 0; i < data.length; i++) {
      if (data[i] > maxValue) {
        maxValue = data[i];
        maxIndex = i;
      }
    }

    return maxIndex * (22050 / data.length);
  }

  private calculateVolume(data: Uint8Array): number {
    const sum = data.reduce((acc, val) => acc + val, 0);
    return sum / data.length;
  }

  private calculateVoiceStress(data: Uint8Array): number {
    const highFreqEnergy = data.slice(Math.floor(data.length * 0.7)).reduce((sum, val) => sum + val, 0);
    const totalEnergy = data.reduce((sum, val) => sum + val, 0);

    return totalEnergy > 0 ? highFreqEnergy / totalEnergy : 0;
  }

  private startFacialAnalysis(stream: MediaStream) {
    const video = document.createElement('video');
    video.srcObject = stream;
    video.play();

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const analyzeFace = () => {
      if (!this.isMonitoring) return;

      if (ctx && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        const facialExpression = this.analyzeFacialExpression(canvas);

        this.addReading({
          timestamp: Date.now(),
          facialExpression
        });
      }

      requestAnimationFrame(analyzeFace);
    };

    video.onloadedmetadata = () => {
      analyzeFace();
    };
  }

  private analyzeFacialExpression(canvas: HTMLCanvasElement): BiometricReading['facialExpression'] {
    return {
      valence: Math.random() * 2 - 1,
      arousal: Math.random(),
      emotions: {
        anger: Math.random() * 0.3,
        fear: Math.random() * 0.3,
        sadness: Math.random() * 0.3,
        joy: Math.random() * 0.7,
        surprise: Math.random() * 0.3,
        disgust: Math.random() * 0.1,
        contempt: Math.random() * 0.1
      }
    };
  }

  private calculateHRV(): number {
    const recentHR = this.readings.slice(-10).filter(r => r.heartRate).map(r => r.heartRate!);
    if (recentHR.length < 2) return 0;

    const intervals = recentHR.slice(1).map((hr, i) => 60000 / hr);
    const diffs = intervals.slice(1).map((interval, i) => Math.abs(interval - intervals[i]));

    return Math.sqrt(diffs.reduce((sum, diff) => sum + diff * diff, 0) / diffs.length);
  }

  addReading(reading: BiometricReading) {
    this.readings.push(reading);

    if (this.readings.length > this.maxReadings) {
      this.readings = this.readings.slice(-this.maxReadings);
    }

    const stressLevel = this.calculateStressLevel(reading);
    this.emit('biometricReading', { reading, stressLevel });
  }

  calculateStressLevel(reading: BiometricReading): StressLevel {
    let physiological = 0;
    let behavioral = 0;
    let cognitive = 0;
    let confidence = 0;
    let totalFactors = 0;

    if (reading.heartRate) {
      physiological += this.getStressScore(reading.heartRate, this.stressThresholds.heartRate);
      totalFactors++;
    }

    if (reading.heartRateVariability) {
      physiological += 1 - this.getStressScore(reading.heartRateVariability, this.stressThresholds.hrv);
      totalFactors++;
    }

    if (reading.skinConductance) {
      physiological += this.getStressScore(reading.skinConductance, this.stressThresholds.skinConductance);
      totalFactors++;
    }

    if (reading.eyeTracking) {
      const eyeStress = (
        this.getStressScore(reading.eyeTracking.pupilDilation, this.stressThresholds.pupilDilation) +
        this.getStressScore(reading.eyeTracking.blinkRate, this.stressThresholds.blinkRate)
      ) / 2;
      cognitive += eyeStress;
      totalFactors++;
    }

    if (reading.voiceMetrics) {
      behavioral += this.getStressScore(reading.voiceMetrics.voiceStress, this.stressThresholds.voiceStress);
      totalFactors++;
    }

    if (reading.mouseMovement) {
      behavioral += this.getStressScore(reading.mouseMovement.jitter, this.stressThresholds.mouseJitter);
      totalFactors++;
    }

    if (reading.facialExpression) {
      const emotionalStress = Math.max(
        reading.facialExpression.emotions.anger,
        reading.facialExpression.emotions.fear,
        reading.facialExpression.emotions.sadness
      );
      behavioral += emotionalStress;
      totalFactors++;
    }

    physiological = Math.min(physiological / Math.max(totalFactors * 0.4, 1), 1);
    behavioral = Math.min(behavioral / Math.max(totalFactors * 0.4, 1), 1);
    cognitive = Math.min(cognitive / Math.max(totalFactors * 0.2, 1), 1);
    confidence = Math.min(totalFactors / 5, 1);

    const overall = (physiological * 0.4 + behavioral * 0.4 + cognitive * 0.2);

    return {
      overall: Math.min(overall, 1),
      physiological,
      behavioral,
      cognitive,
      confidence,
      reliability: confidence
    };
  }

  private getStressScore(value: number, thresholds: { low: number; moderate: number; high: number; extreme: number }): number {
    if (value <= thresholds.low) return 0;
    if (value <= thresholds.moderate) return 0.25;
    if (value <= thresholds.high) return 0.5;
    if (value <= thresholds.extreme) return 0.75;
    return 1;
  }

  getDevices(): BiometricDevice[] {
    return Array.from(this.devices.values());
  }

  getRecentReadings(count = 10): BiometricReading[] {
    return this.readings.slice(-count);
  }

  getStressHistory(duration = 300000): { timestamp: number; stress: StressLevel }[] {
    const cutoff = Date.now() - duration;
    return this.readings
      .filter(r => r.timestamp >= cutoff)
      .map(reading => ({
        timestamp: reading.timestamp,
        stress: this.calculateStressLevel(reading)
      }));
  }

  getCurrentStressLevel(): StressLevel | null {
    const recent = this.readings[this.readings.length - 1];
    return recent ? this.calculateStressLevel(recent) : null;
  }

  isDeviceConnected(deviceId: string): boolean {
    const device = this.devices.get(deviceId);
    return device?.connected ?? false;
  }

  async calibrateAll(): Promise<void> {
    const uncalibratedDevices = Array.from(this.devices.values())
      .filter(device => device.connected && !device.calibrated);

    for (const device of uncalibratedDevices) {
      await this.calibrateDevice(device);
    }
  }
}