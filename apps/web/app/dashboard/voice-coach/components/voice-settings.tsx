'use client';

import React, { useState, useEffect } from 'react';

interface VoiceSettings {
  voiceSpeed: number;
  voicePitch: number;
  selectedVoice: number;
  autoListen: boolean;
  noiseReduction: boolean;
  language: string;
}

interface VoiceSettingsProps {
  settings: VoiceSettings;
  onSettingsChange: (settings: VoiceSettings) => void;
}

export function VoiceSettings({ settings, onSettingsChange }: VoiceSettingsProps) {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [microphoneLevel, setMicrophoneLevel] = useState(0);
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'prompt'>('prompt');

  // Load available voices
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Check microphone permission
  useEffect(() => {
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'microphone' as PermissionName }).then((result) => {
        setPermissionStatus(result.state as any);
        result.onchange = () => {
          setPermissionStatus(result.state as any);
        };
      });
    }
  }, []);

  const handleSettingChange = (key: keyof VoiceSettings, value: any) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  const testVoice = () => {
    if ('speechSynthesis' in window && !isTestingVoice) {
      setIsTestingVoice(true);

      const utterance = new SpeechSynthesisUtterance(
        'Hello! This is how I sound with the current voice settings. I can help you analyze chess positions and improve your game.'
      );

      utterance.rate = settings.voiceSpeed;
      utterance.pitch = settings.voicePitch;

      if (availableVoices[settings.selectedVoice]) {
        utterance.voice = availableVoices[settings.selectedVoice];
      }

      utterance.onend = () => {
        setIsTestingVoice(false);
      };

      utterance.onerror = () => {
        setIsTestingVoice(false);
      };

      window.speechSynthesis.speak(utterance);
    }
  };

  const requestMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionStatus('granted');
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      setPermissionStatus('denied');
    }
  };

  const testMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      microphone.connect(analyser);
      analyser.fftSize = 256;

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setMicrophoneLevel(average);
      };

      const interval = setInterval(updateLevel, 100);

      setTimeout(() => {
        clearInterval(interval);
        setMicrophoneLevel(0);
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
      }, 3000);
    } catch (error) {
      console.error('Microphone test failed:', error);
    }
  };

  const supportedLanguages = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'en-GB', name: 'English (UK)' },
    { code: 'es-ES', name: 'Spanish' },
    { code: 'fr-FR', name: 'French' },
    { code: 'de-DE', name: 'German' },
    { code: 'it-IT', name: 'Italian' },
    { code: 'pt-BR', name: 'Portuguese' },
    { code: 'ru-RU', name: 'Russian' },
    { code: 'zh-CN', name: 'Chinese' },
  ];

  const getVoiceDisplayName = (voice: SpeechSynthesisVoice) => {
    return `${voice.name} (${voice.lang})${voice.default ? ' [Default]' : ''}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-4 border-b bg-gradient-to-r from-orange-50 to-red-50">
        <h3 className="font-medium text-gray-900 mb-2">Voice & Audio Settings</h3>
        <p className="text-sm text-gray-600">
          Customize your voice coaching experience
        </p>
      </div>

      <div className="p-4 space-y-6">
        {/* Microphone Settings */}
        <div>
          <h4 className="font-medium text-gray-900 mb-3">🎤 Microphone</h4>

          <div className="space-y-3">
            {/* Permission Status */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <span className="text-sm font-medium text-gray-700">Microphone Access</span>
                <div className="text-xs text-gray-600">Required for voice commands</div>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  permissionStatus === 'granted'
                    ? 'bg-green-100 text-green-800'
                    : permissionStatus === 'denied'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {permissionStatus === 'granted' ? '✓ Granted' :
                   permissionStatus === 'denied' ? '✗ Denied' : '? Not Set'}
                </span>
                {permissionStatus !== 'granted' && (
                  <button
                    onClick={requestMicrophonePermission}
                    className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                  >
                    Grant Access
                  </button>
                )}
              </div>
            </div>

            {/* Microphone Test */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <span className="text-sm font-medium text-gray-700">Test Microphone</span>
                <div className="text-xs text-gray-600">Check audio input levels</div>
              </div>
              <div className="flex items-center space-x-3">
                {microphoneLevel > 0 && (
                  <div className="flex items-center space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-1 h-4 rounded ${
                          microphoneLevel > i * 40 ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                      ></div>
                    ))}
                  </div>
                )}
                <button
                  onClick={testMicrophone}
                  disabled={permissionStatus !== 'granted'}
                  className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 disabled:opacity-50"
                >
                  Test Mic
                </button>
              </div>
            </div>

            {/* Auto Listen Setting */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-gray-700">Auto-Listen</span>
                <div className="text-xs text-gray-600">Automatically resume listening after coach responds</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoListen}
                  onChange={(e) => handleSettingChange('autoListen', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Noise Reduction */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-gray-700">Noise Reduction</span>
                <div className="text-xs text-gray-600">Filter background noise for better recognition</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.noiseReduction}
                  onChange={(e) => handleSettingChange('noiseReduction', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Voice Output Settings */}
        <div>
          <h4 className="font-medium text-gray-900 mb-3">🔊 Voice Output</h4>

          <div className="space-y-4">
            {/* Voice Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Voice
              </label>
              <select
                value={settings.selectedVoice}
                onChange={(e) => handleSettingChange('selectedVoice', parseInt(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              >
                {availableVoices.map((voice, index) => (
                  <option key={index} value={index}>
                    {getVoiceDisplayName(voice)}
                  </option>
                ))}
              </select>
            </div>

            {/* Speech Speed */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Speech Speed: {settings.voiceSpeed.toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.voiceSpeed}
                onChange={(e) => handleSettingChange('voiceSpeed', parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Slow</span>
                <span>Normal</span>
                <span>Fast</span>
              </div>
            </div>

            {/* Voice Pitch */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Voice Pitch: {settings.voicePitch.toFixed(1)}
              </label>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.voicePitch}
                onChange={(e) => handleSettingChange('voicePitch', parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Low</span>
                <span>Normal</span>
                <span>High</span>
              </div>
            </div>

            {/* Test Voice */}
            <button
              onClick={testVoice}
              disabled={isTestingVoice}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isTestingVoice ? (
                <span className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Testing Voice...
                </span>
              ) : (
                '🔊 Test Voice Settings'
              )}
            </button>
          </div>
        </div>

        {/* Language Settings */}
        <div>
          <h4 className="font-medium text-gray-900 mb-3">🌐 Language</h4>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Recognition Language
            </label>
            <select
              value={settings.language}
              onChange={(e) => handleSettingChange('language', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              {supportedLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-600 mt-1">
              Choose the language for voice command recognition
            </p>
          </div>
        </div>

        {/* Advanced Settings */}
        <div>
          <h4 className="font-medium text-gray-900 mb-3">⚙️ Advanced</h4>

          <div className="space-y-3">
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <svg className="w-4 h-4 text-yellow-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div className="text-xs text-yellow-800">
                  <div className="font-medium mb-1">Browser Compatibility</div>
                  <div>Voice features require a modern browser with Web Speech API support. Works best in Chrome, Edge, and Safari.</div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                // Reset to defaults
                onSettingsChange({
                  voiceSpeed: 1.0,
                  voicePitch: 1.0,
                  selectedVoice: 0,
                  autoListen: true,
                  noiseReduction: true,
                  language: 'en-US',
                });
              }}
              className="w-full px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              Reset to Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}