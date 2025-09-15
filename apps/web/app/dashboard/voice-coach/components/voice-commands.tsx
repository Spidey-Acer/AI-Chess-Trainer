'use client';

import React, { useState } from 'react';

interface CommandCategory {
  title: string;
  icon: string;
  commands: Array<{
    phrase: string;
    description: string;
    example?: string;
  }>;
}

export function VoiceCommands() {
  const [selectedCategory, setSelectedCategory] = useState<string>('analysis');

  const commandCategories: Record<string, CommandCategory> = {
    analysis: {
      title: 'Position Analysis',
      icon: '📊',
      commands: [
        {
          phrase: '"Analyze this position"',
          description: 'Get a comprehensive analysis of the current board position',
          example: 'Provides evaluation, key features, and strategic insights'
        },
        {
          phrase: '"What\'s the evaluation?"',
          description: 'Get the current position evaluation in centipawns',
          example: 'Returns numerical assessment like "+0.5" or "Black is slightly better"'
        },
        {
          phrase: '"Show me the best move"',
          description: 'Get the engine\'s top recommendation with explanation',
          example: 'Suggests best move with strategic reasoning'
        },
        {
          phrase: '"Is this winning?"',
          description: 'Determine if the current position is winning, drawn, or losing',
          example: 'Evaluates winning chances and provides assessment'
        },
        {
          phrase: '"Explain this position"',
          description: 'Get detailed explanation of position characteristics',
          example: 'Discusses pawn structure, piece activity, and plans'
        }
      ]
    },
    moves: {
      title: 'Move Commands',
      icon: '♟️',
      commands: [
        {
          phrase: '"Play knight to f3"',
          description: 'Make a specific move using descriptive notation',
          example: 'Moves the knight to the f3 square'
        },
        {
          phrase: '"Move e4 to e5"',
          description: 'Move a piece from one square to another',
          example: 'Uses coordinate notation for precise moves'
        },
        {
          phrase: '"Castle kingside"',
          description: 'Perform castling moves',
          example: 'Executes castling if legal'
        },
        {
          phrase: '"Take on d5"',
          description: 'Capture a piece on a specific square',
          example: 'Captures with the appropriate piece'
        },
        {
          phrase: '"Undo last move"',
          description: 'Take back the previous move',
          example: 'Reverts to the previous position'
        }
      ]
    },
    training: {
      title: 'Training & Learning',
      icon: '🎯',
      commands: [
        {
          phrase: '"Show me tactics"',
          description: 'Find tactical opportunities in the position',
          example: 'Highlights pins, forks, skewers, and combinations'
        },
        {
          phrase: '"What are my weaknesses?"',
          description: 'Identify areas for improvement in your play',
          example: 'Analyzes recent games to find patterns'
        },
        {
          phrase: '"Teach me this opening"',
          description: 'Get explanation of opening principles and moves',
          example: 'Provides opening theory and typical plans'
        },
        {
          phrase: '"How do I improve?"',
          description: 'Get personalized study recommendations',
          example: 'Suggests specific areas and resources for improvement'
        },
        {
          phrase: '"Practice endgames"',
          description: 'Start endgame training exercises',
          example: 'Sets up endgame positions for practice'
        }
      ]
    },
    strategy: {
      title: 'Strategic Guidance',
      icon: '🧠',
      commands: [
        {
          phrase: '"What\'s the plan here?"',
          description: 'Get strategic guidance for the position',
          example: 'Suggests short and long-term plans'
        },
        {
          phrase: '"How should I improve my pieces?"',
          description: 'Get advice on piece coordination and development',
          example: 'Identifies poorly placed pieces and improvement ideas'
        },
        {
          phrase: '"Where are the weaknesses?"',
          description: 'Identify weak squares and pieces in the position',
          example: 'Points out structural and tactical weaknesses'
        },
        {
          phrase: '"Should I trade pieces?"',
          description: 'Get advice on piece exchanges',
          example: 'Evaluates whether trades favor your position'
        },
        {
          phrase: '"What about the pawn structure?"',
          description: 'Analyze the pawn formation and its implications',
          example: 'Discusses pawn chains, islands, and breaks'
        }
      ]
    },
    mistakes: {
      title: 'Mistake Analysis',
      icon: '⚠️',
      commands: [
        {
          phrase: '"What did I do wrong?"',
          description: 'Analyze recent mistakes in your play',
          example: 'Identifies blunders and suggests improvements'
        },
        {
          phrase: '"Why was that a mistake?"',
          description: 'Get explanation for why a move was suboptimal',
          example: 'Explains the consequences of the move'
        },
        {
          phrase: '"Show me better moves"',
          description: 'Get alternative move suggestions',
          example: 'Provides stronger candidate moves with explanations'
        },
        {
          phrase: '"How can I avoid this mistake?"',
          description: 'Get advice on preventing similar errors',
          example: 'Offers general principles and calculation tips'
        },
        {
          phrase: '"Analyze my last game"',
          description: 'Review and analyze a completed game',
          example: 'Provides comprehensive game analysis with key moments'
        }
      ]
    },
    general: {
      title: 'General Commands',
      icon: '💬',
      commands: [
        {
          phrase: '"Help"',
          description: 'Get general help and command overview',
          example: 'Lists available commands and features'
        },
        {
          phrase: '"New game"',
          description: 'Start a fresh chess game',
          example: 'Resets the board to starting position'
        },
        {
          phrase: '"Load this position"',
          description: 'Set up a specific position from FEN or description',
          example: 'Sets board to the described position'
        },
        {
          phrase: '"Save this game"',
          description: 'Save the current game for later analysis',
          example: 'Stores game in your personal library'
        },
        {
          phrase: '"What time is it?"',
          description: 'Get current time and session duration',
          example: 'Shows time and coaching session statistics'
        }
      ]
    }
  };

  const categories = Object.keys(commandCategories);

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-4 border-b bg-gradient-to-r from-purple-50 to-pink-50">
        <h3 className="font-medium text-gray-900 mb-2">Voice Commands Guide</h3>
        <p className="text-sm text-gray-600">
          Learn the voice commands you can use with your AI chess coach
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex overflow-x-auto border-b">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`flex-shrink-0 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              selectedCategory === category
                ? 'border-purple-500 text-purple-600 bg-purple-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="mr-2">{commandCategories[category].icon}</span>
            {commandCategories[category].title}
          </button>
        ))}
      </div>

      {/* Command List */}
      <div className="p-4">
        <div className="space-y-4">
          {commandCategories[selectedCategory].commands.map((command, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <code className="text-sm font-mono bg-purple-100 text-purple-800 px-2 py-1 rounded">
                  {command.phrase}
                </code>
                <button
                  onClick={() => {
                    // Copy command to clipboard
                    navigator.clipboard.writeText(command.phrase.replace(/"/g, ''));
                  }}
                  className="text-xs text-gray-500 hover:text-gray-700 ml-2"
                  title="Copy command"
                >
                  📋
                </button>
              </div>

              <p className="text-sm text-gray-700 mb-2">{command.description}</p>

              {command.example && (
                <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                  <span className="font-medium">Example: </span>
                  {command.example}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Tips for Better Recognition */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">💡 Voice Recognition Tips</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Speak clearly and at a moderate pace</li>
            <li>• Use the exact phrases shown above for best results</li>
            <li>• Wait for the coach to finish speaking before giving new commands</li>
            <li>• Chess notation works better than coordinates (e.g., "knight to f3" vs "knight f3")</li>
            <li>• You can interrupt by saying "stop" or "pause"</li>
            <li>• Use "repeat" to hear the last response again</li>
          </ul>
        </div>

        {/* Quick Reference */}
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <h4 className="font-medium text-green-900 mb-2">🚀 Quick Start Commands</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[
              'Analyze this position',
              'What\'s the best move?',
              'Show me tactics',
              'What\'s the plan here?',
              'Help me improve',
              'New game'
            ].map((cmd, index) => (
              <button
                key={index}
                onClick={() => {
                  // This would trigger the voice command in a real implementation
                  console.log(`Quick command: ${cmd}`);
                }}
                className="text-left px-3 py-2 text-sm bg-white border border-green-200 rounded hover:bg-green-100 transition-colors"
              >
                <code className="text-green-700">"{cmd}"</code>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}