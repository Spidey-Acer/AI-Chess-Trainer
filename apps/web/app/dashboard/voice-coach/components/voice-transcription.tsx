'use client';

import React, { useEffect, useState } from 'react';

interface VoiceTranscriptionProps {
  currentTranscription: string;
  lastCommand: string | null;
  isListening: boolean;
  isProcessing: boolean;
}

export function VoiceTranscription({
  currentTranscription,
  lastCommand,
  isListening,
  isProcessing,
}: VoiceTranscriptionProps) {
  const [confidence, setConfidence] = useState(0);
  const [wordCount, setWordCount] = useState(0);

  useEffect(() => {
    if (currentTranscription) {
      setWordCount(currentTranscription.split(' ').filter(word => word.length > 0).length);
      // Simulate confidence based on transcription length and clarity
      const baseConfidence = Math.min(currentTranscription.length * 2, 90);
      const clarity = currentTranscription.includes('?') || currentTranscription.includes('.') ? 10 : 0;
      setConfidence(Math.min(baseConfidence + clarity, 95));
    } else {
      setWordCount(0);
      setConfidence(0);
    }
  }, [currentTranscription]);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600 bg-green-50';
    if (confidence >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 80) return 'High';
    if (confidence >= 60) return 'Medium';
    return 'Low';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${
              isListening ? 'bg-red-500 animate-pulse' : 'bg-gray-400'
            }`}></div>
            <h3 className="font-medium text-gray-900">Voice Recognition</h3>
          </div>
          {currentTranscription && (
            <div className="flex items-center space-x-3 text-sm">
              <span className="text-gray-600">{wordCount} words</span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${getConfidenceColor(confidence)}`}>
                {getConfidenceLabel(confidence)} ({confidence}%)
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        {/* Current Transcription */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">
              {isListening ? 'Listening...' : 'Ready to listen'}
            </label>
            {isProcessing && (
              <div className="flex items-center space-x-1 text-xs text-blue-600">
                <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600"></div>
                <span>Processing command</span>
              </div>
            )}
          </div>

          <div className={`min-h-16 p-3 border-2 rounded-lg transition-all ${
            isListening
              ? 'border-blue-500 bg-blue-50'
              : currentTranscription
                ? 'border-green-500 bg-green-50'
                : 'border-gray-200 bg-gray-50'
          }`}>
            {currentTranscription ? (
              <div>
                <p className="text-gray-900 text-sm leading-relaxed">
                  {currentTranscription}
                </p>
                {isListening && (
                  <div className="mt-2 flex items-center space-x-1">
                    <div className="w-1 h-3 bg-blue-500 animate-pulse"></div>
                    <div className="w-1 h-4 bg-blue-500 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-1 h-3 bg-blue-500 animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                    <span className="text-xs text-blue-600 ml-2">Still listening...</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  {isListening ? (
                    <>
                      <div className="w-12 h-12 mx-auto mb-2 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                      </div>
                      <p className="text-gray-600 text-sm">Speak now... I'm listening</p>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 mx-auto mb-2 bg-gray-300 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                      </div>
                      <p className="text-gray-500 text-sm">Click "Start Listening" to begin</p>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Last Processed Command */}
        {lastCommand && (
          <div className="mb-4">
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Last Command Processed
            </label>
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-gray-900 text-sm">{lastCommand}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Processed {new Date().toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recognition Quality Indicator */}
        {currentTranscription && (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Recognition Quality</span>
                <span className="text-xs text-gray-600">{confidence}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    confidence >= 80 ? 'bg-green-500' : confidence >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${confidence}%` }}
                ></div>
              </div>
            </div>

            {/* Audio Level Indicator (Simulated) */}
            {isListening && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">Audio Level</span>
                  <span className="text-xs text-gray-600">Good</span>
                </div>
                <div className="flex space-x-1">
                  {[...Array(10)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-2 h-4 rounded-sm ${
                        i < 7 ? 'bg-green-500' : 'bg-gray-300'
                      }`}
                      style={{
                        animation: i < 7 ? `pulse ${0.5 + i * 0.1}s infinite` : 'none'
                      }}
                    ></div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tips */}
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start space-x-2">
            <svg className="w-4 h-4 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-xs text-blue-800">
              <div className="font-medium mb-1">Voice Recognition Tips</div>
              <ul className="space-y-1">
                <li>• Speak clearly and at a normal pace</li>
                <li>• Use chess notation (e.g., "move knight to f3")</li>
                <li>• Try commands like "analyze position" or "best move"</li>
                <li>• Pause briefly between commands</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}