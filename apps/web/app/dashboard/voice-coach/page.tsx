'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChessBoard } from '@chessmind/ui';
import { useGameStore } from '@chessmind/chess-engine';
import { VoiceControlPanel } from './components/voice-control-panel';
import { VoiceTranscription } from './components/voice-transcription';
import { VoiceSettings } from './components/voice-settings';
import { VoiceCommands } from './components/voice-commands';
import { CoachingSession } from './components/coaching-session';

interface VoiceCoachState {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  currentTranscription: string;
  lastCommand: string | null;
  sessionActive: boolean;
  conversationHistory: Array<{
    id: string;
    type: 'user' | 'coach';
    content: string;
    timestamp: Date;
    audioUrl?: string;
  }>;
}

export default function VoiceCoachPage() {
  const {
    gameState,
    makeMove,
    loadFEN,
    resetGame,
  } = useGameStore();

  const [voiceState, setVoiceState] = useState<VoiceCoachState>({
    isListening: false,
    isProcessing: false,
    isSpeaking: false,
    currentTranscription: '',
    lastCommand: null,
    sessionActive: false,
    conversationHistory: [],
  });

  const [settings, setSettings] = useState({
    voiceSpeed: 1.0,
    voicePitch: 1.0,
    selectedVoice: 0,
    autoListen: true,
    noiseReduction: true,
    language: 'en-US',
  });

  const [coaching, setCoaching] = useState({
    mode: 'analysis' as 'analysis' | 'training' | 'practice',
    difficulty: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
    focus: 'general' as 'general' | 'tactics' | 'strategy' | 'endgame',
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();

      if (recognitionRef.current) {
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = settings.language;

        recognitionRef.current.onstart = () => {
          setVoiceState(prev => ({ ...prev, isListening: true }));
        };

        recognitionRef.current.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          setVoiceState(prev => ({
            ...prev,
            currentTranscription: finalTranscript || interimTranscript
          }));

          if (finalTranscript) {
            processVoiceCommand(finalTranscript.trim());
          }
        };

        recognitionRef.current.onend = () => {
          setVoiceState(prev => ({ ...prev, isListening: false }));
          if (settings.autoListen && voiceState.sessionActive) {
            setTimeout(() => startListening(), 1000);
          }
        };

        recognitionRef.current.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setVoiceState(prev => ({ ...prev, isListening: false }));
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [settings.language, settings.autoListen, voiceState.sessionActive]);

  const startListening = () => {
    if (recognitionRef.current && !voiceState.isListening) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && voiceState.isListening) {
      recognitionRef.current.stop();
    }
  };

  const processVoiceCommand = async (command: string) => {
    setVoiceState(prev => ({
      ...prev,
      isProcessing: true,
      lastCommand: command,
      conversationHistory: [...prev.conversationHistory, {
        id: `user-${Date.now()}`,
        type: 'user',
        content: command,
        timestamp: new Date(),
      }]
    }));

    // Parse and execute voice commands
    const response = await handleVoiceCommand(command);

    // Add coach response to history
    setVoiceState(prev => ({
      ...prev,
      isProcessing: false,
      conversationHistory: [...prev.conversationHistory, {
        id: `coach-${Date.now()}`,
        type: 'coach',
        content: response,
        timestamp: new Date(),
      }]
    }));

    // Speak the response
    speakResponse(response);
  };

  const handleVoiceCommand = async (command: string): Promise<string> => {
    const lowerCommand = command.toLowerCase();

    // Chess move commands
    if (lowerCommand.includes('move') || lowerCommand.includes('play')) {
      const moveMatch = command.match(/([a-h][1-8])\s*(?:to\s*)?([a-h][1-8])|([NBRQK]?[a-h]?[1-8]?[x]?[a-h][1-8][+#]?)/i);
      if (moveMatch) {
        const move = moveMatch[0];
        try {
          makeMove(move);
          return `I've played ${move}. This move aims to improve your position. Would you like me to explain why this is a good choice?`;
        } catch (error) {
          return `I couldn't make that move. Please try a different move or ask me to suggest the best move in this position.`;
        }
      }
    }

    // Analysis commands
    if (lowerCommand.includes('analyze') || lowerCommand.includes('evaluation')) {
      return `Looking at this position, I see several interesting features. The position is roughly equal, with both sides having good piece activity. The key factors here are central control and piece coordination. Would you like me to elaborate on any specific aspect?`;
    }

    // Best move suggestions
    if (lowerCommand.includes('best move') || lowerCommand.includes('what should i play')) {
      return `In this position, I recommend focusing on central control. The best move appears to be developing your pieces toward active squares while maintaining king safety. Consider moves that improve your piece coordination.`;
    }

    // Mistake identification
    if (lowerCommand.includes('mistake') || lowerCommand.includes('blunder') || lowerCommand.includes('error')) {
      return `I notice that the last move could have been stronger. Instead of that move, you might consider developing your pieces more actively or improving your king position. Remember, every move should have a clear purpose.`;
    }

    // Opening advice
    if (lowerCommand.includes('opening') || lowerCommand.includes('start')) {
      return `For the opening, focus on the fundamental principles: control the center with pawns, develop knights before bishops, castle early for king safety, and don't move the same piece twice without a good reason. What specific opening would you like to explore?`;
    }

    // Endgame guidance
    if (lowerCommand.includes('endgame') || lowerCommand.includes('ending')) {
      return `In the endgame, remember the key principles: activate your king, create passed pawns, and coordinate your pieces. King activity becomes crucial in endings. Would you like me to demonstrate a specific endgame technique?`;
    }

    // Tactical training
    if (lowerCommand.includes('tactic') || lowerCommand.includes('combination') || lowerCommand.includes('puzzle')) {
      return `Let's work on tactics! I see some tactical possibilities in this position. Look for patterns like pins, forks, and discovered attacks. Take your time to calculate the variations. What tactical ideas do you see?`;
    }

    // General help
    if (lowerCommand.includes('help') || lowerCommand.includes('command')) {
      return `I'm here to help with your chess! You can ask me to analyze positions, suggest moves, explain tactics, or discuss strategy. Try saying things like "What's the best move?", "Analyze this position", or "Explain this tactic".`;
    }

    // Position setup
    if (lowerCommand.includes('setup') || lowerCommand.includes('position')) {
      return `I can help you set up specific positions. You can say "Load starting position" for a new game, or describe a position you'd like to practice. What position would you like to work with?`;
    }

    // Default response
    return `I understand you're asking about the position. This is a complex game with many nuances. The current position offers opportunities for both tactical and strategic play. Could you be more specific about what aspect you'd like me to focus on?`;
  };

  const speakResponse = (text: string) => {
    if ('speechSynthesis' in window) {
      // Stop any current speech
      window.speechSynthesis.cancel();

      setVoiceState(prev => ({ ...prev, isSpeaking: true }));

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = settings.voiceSpeed;
      utterance.pitch = settings.voicePitch;

      const voices = window.speechSynthesis.getVoices();
      if (voices[settings.selectedVoice]) {
        utterance.voice = voices[settings.selectedVoice];
      }

      utterance.onend = () => {
        setVoiceState(prev => ({ ...prev, isSpeaking: false }));
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);
        setVoiceState(prev => ({ ...prev, isSpeaking: false }));
      };

      synthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setVoiceState(prev => ({ ...prev, isSpeaking: false }));
    }
  };

  const startSession = () => {
    setVoiceState(prev => ({ ...prev, sessionActive: true }));
    const welcomeMessage = `Welcome to your voice coaching session! I'm here to help you improve your chess. You can ask me questions, request analysis, or get move suggestions. What would you like to work on today?`;

    setVoiceState(prev => ({
      ...prev,
      conversationHistory: [{
        id: `coach-welcome`,
        type: 'coach',
        content: welcomeMessage,
        timestamp: new Date(),
      }]
    }));

    speakResponse(welcomeMessage);

    if (settings.autoListen) {
      setTimeout(() => startListening(), 2000);
    }
  };

  const endSession = () => {
    stopListening();
    stopSpeaking();
    setVoiceState(prev => ({
      ...prev,
      sessionActive: false,
      conversationHistory: []
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Voice Chess Coach</h1>
              <p className="text-gray-600">Interactive voice-powered chess coaching</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                voiceState.sessionActive
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {voiceState.sessionActive ? '🟢 Session Active' : '⚫ Session Inactive'}
              </div>
              {!voiceState.sessionActive ? (
                <button
                  onClick={startSession}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Start Voice Session
                </button>
              ) : (
                <button
                  onClick={endSession}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  End Session
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Chess Board */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex justify-center">
                <ChessBoard
                  width={480}
                  height={480}
                  showCoordinates={true}
                  showLastMove={true}
                />
              </div>
            </div>

            {/* Voice Control Panel */}
            <VoiceControlPanel
              voiceState={voiceState}
              onStartListening={startListening}
              onStopListening={stopListening}
              onStopSpeaking={stopSpeaking}
              onStartSession={startSession}
              onEndSession={endSession}
            />
          </div>

          {/* Voice Interface */}
          <div className="lg:col-span-2 space-y-6">
            {/* Real-time Transcription */}
            <VoiceTranscription
              currentTranscription={voiceState.currentTranscription}
              lastCommand={voiceState.lastCommand}
              isListening={voiceState.isListening}
              isProcessing={voiceState.isProcessing}
            />

            {/* Coaching Session */}
            <CoachingSession
              conversationHistory={voiceState.conversationHistory}
              coaching={coaching}
              onCoachingChange={setCoaching}
              isSpeaking={voiceState.isSpeaking}
            />

            {/* Voice Commands Guide */}
            <VoiceCommands />

            {/* Voice Settings */}
            <VoiceSettings
              settings={settings}
              onSettingsChange={setSettings}
            />
          </div>
        </div>
      </div>
    </div>
  );
}