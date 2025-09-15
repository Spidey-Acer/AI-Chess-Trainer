'use client';

import React from 'react';

interface VoiceControlPanelProps {
  voiceState: {
    isListening: boolean;
    isProcessing: boolean;
    isSpeaking: boolean;
    sessionActive: boolean;
  };
  onStartListening: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onStartSession: () => void;
  onEndSession: () => void;
}

export function VoiceControlPanel({
  voiceState,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  onStartSession,
  onEndSession,
}: VoiceControlPanelProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <h3 className="font-medium text-gray-900 mb-4">Voice Controls</h3>

      {/* Main Control Buttons */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Listening Control */}
        <div className="text-center">
          <button
            onClick={voiceState.isListening ? onStopListening : onStartListening}
            disabled={!voiceState.sessionActive}
            className={`w-full h-20 rounded-lg font-medium transition-all ${
              voiceState.isListening
                ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg'
                : 'bg-blue-500 text-white hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed'
            }`}
          >
            {voiceState.isListening ? (
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 bg-white rounded-full animate-pulse mb-1"></div>
                <span>Stop Listening</span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                <span>Start Listening</span>
              </div>
            )}
          </button>
          {voiceState.isListening && (
            <p className="text-xs text-gray-600 mt-2">🎤 Listening for commands...</p>
          )}
        </div>

        {/* Speaking Control */}
        <div className="text-center">
          <button
            onClick={onStopSpeaking}
            disabled={!voiceState.isSpeaking}
            className="w-full h-20 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
          >
            <div className="flex flex-col items-center">
              {voiceState.isSpeaking ? (
                <>
                  <div className="flex space-x-1 mb-1">
                    <div className="w-1 h-4 bg-white animate-pulse"></div>
                    <div className="w-1 h-6 bg-white animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-1 h-4 bg-white animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span>Stop Speaking</span>
                </>
              ) : (
                <>
                  <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M8.5 21l3-3h5.5A2.5 2.5 0 0019.5 16V6A2.5 2.5 0 0017 3.5H6.5A2.5 2.5 0 004 6v10A2.5 2.5 0 006.5 18.5h3l3 3z" />
                  </svg>
                  <span>Not Speaking</span>
                </>
              )}
            </div>
          </button>
          {voiceState.isSpeaking && (
            <p className="text-xs text-gray-600 mt-2">🔊 Coach is speaking...</p>
          )}
        </div>
      </div>

      {/* Session Control */}
      <div className="border-t pt-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Session Status</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            voiceState.sessionActive
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {voiceState.sessionActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        {!voiceState.sessionActive ? (
          <button
            onClick={onStartSession}
            className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            🚀 Start Voice Coaching Session
          </button>
        ) : (
          <button
            onClick={onEndSession}
            className="w-full px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            🛑 End Coaching Session
          </button>
        )}
      </div>

      {/* Status Indicators */}
      <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
        <div className={`p-2 rounded text-center ${
          voiceState.isListening ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
        }`}>
          <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${
            voiceState.isListening ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'
          }`}></div>
          Listening
        </div>

        <div className={`p-2 rounded text-center ${
          voiceState.isProcessing ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-600'
        }`}>
          <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${
            voiceState.isProcessing ? 'bg-yellow-500 animate-spin' : 'bg-gray-400'
          }`}></div>
          Processing
        </div>

        <div className={`p-2 rounded text-center ${
          voiceState.isSpeaking ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-600'
        }`}>
          <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${
            voiceState.isSpeaking ? 'bg-orange-500 animate-pulse' : 'bg-gray-400'
          }`}></div>
          Speaking
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 space-y-2">
        <div className="text-sm font-medium text-gray-700 mb-2">Quick Voice Commands</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              // Simulate voice command
              if (voiceState.sessionActive) {
                // This would trigger the voice command processing
                console.log('Voice command: What is the best move?');
              }
            }}
            disabled={!voiceState.sessionActive}
            className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded transition-colors"
          >
            "Best move?"
          </button>
          <button
            onClick={() => {
              if (voiceState.sessionActive) {
                console.log('Voice command: Analyze position');
              }
            }}
            disabled={!voiceState.sessionActive}
            className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded transition-colors"
          >
            "Analyze position"
          </button>
          <button
            onClick={() => {
              if (voiceState.sessionActive) {
                console.log('Voice command: Explain this move');
              }
            }}
            disabled={!voiceState.sessionActive}
            className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded transition-colors"
          >
            "Explain move"
          </button>
          <button
            onClick={() => {
              if (voiceState.sessionActive) {
                console.log('Voice command: Show tactics');
              }
            }}
            disabled={!voiceState.sessionActive}
            className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded transition-colors"
          >
            "Show tactics"
          </button>
        </div>
      </div>

      {/* Browser Support Info */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <svg className="w-4 h-4 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-xs text-blue-800">
            <div className="font-medium mb-1">Browser Support</div>
            <div>Voice features work best in Chrome, Edge, and Safari. Make sure to allow microphone access when prompted.</div>
          </div>
        </div>
      </div>
    </div>
  );
}