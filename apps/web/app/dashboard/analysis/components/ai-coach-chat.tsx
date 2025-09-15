'use client';

import React, { useState, useRef, useEffect } from 'react';
import { GameState } from '@chessmind/chess-engine';

interface AIChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  relatedMove?: number;
}

interface AICoachChatProps {
  gameState: GameState;
  selectedMove: number | null;
}

export function AICoachChat({ gameState, selectedMove }: AICoachChatProps) {
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize with welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: '1',
          content: 'Hello! I\'m your AI chess coach. I can help you understand positions, explain moves, suggest improvements, and answer any chess questions you have. What would you like to know?',
          sender: 'ai',
          timestamp: new Date(),
        },
      ]);
    }
  }, [messages.length]);

  // Auto-suggest analysis when a move is selected
  useEffect(() => {
    if (selectedMove !== null && gameState.moves[selectedMove]) {
      const move = gameState.moves[selectedMove];
      const moveNumber = Math.floor(selectedMove / 2) + 1;
      const color = selectedMove % 2 === 0 ? 'White' : 'Black';

      const autoMessage: AIChatMessage = {
        id: `auto-${selectedMove}`,
        content: `I notice you selected move ${moveNumber}${selectedMove % 2 === 0 ? '.' : '...'} ${move.san} by ${color}. Would you like me to explain this move or suggest alternatives?`,
        sender: 'ai',
        timestamp: new Date(),
        relatedMove: selectedMove,
      };

      setMessages(prev => {
        // Don't add duplicate auto-messages for the same move
        if (prev.some(msg => msg.relatedMove === selectedMove)) {
          return prev;
        }
        return [...prev, autoMessage];
      });
    }
  }, [selectedMove, gameState.moves]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: AIChatMessage = {
      id: `user-${Date.now()}`,
      content: inputMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    // Simulate AI response - in production this would call your Claude API
    setTimeout(() => {
      const aiResponse = generateAIResponse(inputMessage, gameState, selectedMove);

      const aiMessage: AIChatMessage = {
        id: `ai-${Date.now()}`,
        content: aiResponse,
        sender: 'ai',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
      setIsLoading(false);
    }, 1000 + Math.random() * 2000); // Simulate variable response time
  };

  const generateAIResponse = (query: string, gameState: GameState, selectedMove: number | null): string => {
    const lowerQuery = query.toLowerCase();

    // Context-aware responses based on game state
    if (lowerQuery.includes('explain') && selectedMove !== null) {
      const move = gameState.moves[selectedMove];
      const moveNumber = Math.floor(selectedMove / 2) + 1;
      return `Move ${moveNumber}${selectedMove % 2 === 0 ? '.' : '...'} ${move?.san} is interesting. This move aims to control key squares and maintain piece activity. In this position, the player is focusing on central control and piece coordination. The move follows good chess principles by improving piece placement while keeping the king safe.`;
    }

    if (lowerQuery.includes('mistake') || lowerQuery.includes('blunder')) {
      return `Looking at the game, I can see a few areas where improvements could be made. The most significant was allowing a tactical shot that could have been avoided with more careful calculation. In general, spending a bit more time on candidate moves and checking for tactical themes like pins, forks, and discovered attacks would help prevent such mistakes.`;
    }

    if (lowerQuery.includes('opening')) {
      return `The opening phase was handled reasonably well. You followed sound principles: developing pieces toward the center, controlling key squares, and ensuring king safety. For future games, consider studying the specific opening variations you encounter to understand the typical plans and piece setups. This will help you navigate the opening with more confidence.`;
    }

    if (lowerQuery.includes('endgame')) {
      return `Endgame technique is crucial for converting advantages into wins. In this position, the key principles are: activate your king, create passed pawns, and use your pieces actively. Practice basic endgame patterns like king and pawn vs king, and rook endgames. These fundamentals will serve you well in practical games.`;
    }

    if (lowerQuery.includes('strategy') || lowerQuery.includes('plan')) {
      return `Strategic planning in chess involves assessing the position's characteristics: pawn structure, piece activity, king safety, and space advantage. In this game, the key strategic elements include controlling the center, improving piece coordination, and identifying the correct pawn breaks. Always ask yourself: "What is my worst piece and how can I improve it?"`;
    }

    if (lowerQuery.includes('tactics') || lowerQuery.includes('tactical')) {
      return `Tactical awareness is essential for chess improvement. In this position, I notice several tactical motifs: potential pins along the files, fork opportunities with the knight, and possible discovered attacks. Practice tactical puzzles daily focusing on pattern recognition. The more patterns you know, the faster you'll spot them in your games.`;
    }

    if (lowerQuery.includes('time') || lowerQuery.includes('clock')) {
      return `Time management is a crucial skill in chess. For your level, I recommend spending more time on critical moments: when there's a tactical opportunity, during transitions between game phases, and when your opponent creates threats. Use the 40-40-20 rule: 40% of time for opening/early middlegame, 40% for complex middlegame positions, and 20% for endgame technique.`;
    }

    if (lowerQuery.includes('improve') || lowerQuery.includes('study')) {
      return `To improve your chess, focus on these key areas: solve tactical puzzles daily (15-20 minutes), study master games in your favorite openings, practice basic endgames, and analyze your games deeply. Consider keeping a chess journal of lessons learned from each game. Consistent study in small doses is more effective than long, infrequent sessions.`;
    }

    if (lowerQuery.includes('rating') || lowerQuery.includes('strength')) {
      return `Based on this game, your playing strength appears to be in the intermediate range. You show good understanding of fundamental principles but could benefit from improved tactical calculation and endgame technique. Focus on reducing blunders first, then work on recognizing key positions and patterns. Rating improvement comes naturally with focused study and practice.`;
    }

    // Default responses for common patterns
    if (lowerQuery.includes('?') || lowerQuery.includes('what') || lowerQuery.includes('how') || lowerQuery.includes('why')) {
      return `That's a great question! Chess is all about understanding the "why" behind moves. In this position, the key factors to consider are piece activity, pawn structure, and king safety. Each move should aim to improve your position while addressing your opponent's threats. Would you like me to elaborate on any specific aspect of the position?`;
    }

    // Fallback response
    return `I understand you're asking about the position. Chess is a complex game with many layers of strategy and tactics. This position offers opportunities for both sides to improve their piece coordination and create threats. I recommend analyzing candidate moves systematically: look at checks, captures, and threats first, then consider positional improvements. What specific aspect would you like to explore further?`;
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedQuestions = [
    'Explain this move',
    'What should I do here?',
    'Analyze my mistakes',
    'How can I improve?',
    'What\'s the best plan?',
    'Is this position winning?',
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
            AI
          </div>
          <div>
            <h3 className="font-medium text-gray-900">Chess Coach</h3>
            <p className="text-sm text-gray-600">Powered by Claude AI</p>
          </div>
          <div className="ml-auto">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600 font-medium">Online</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="h-80 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.sender === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {message.relatedMove !== null && (
                <div className="text-xs opacity-75 mb-1">
                  📍 Move {Math.floor(message.relatedMove / 2) + 1}
                  {message.relatedMove % 2 === 0 ? '.' : '...'}
                </div>
              )}
              <p className="text-sm">{message.content}</p>
              <p className={`text-xs mt-1 ${
                message.sender === 'user' ? 'text-blue-100' : 'text-gray-500'
              }`}>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-4 py-2">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-gray-600">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 border-t bg-gray-50">
          <p className="text-xs text-gray-600 mb-2">Try asking:</p>
          <div className="flex flex-wrap gap-1">
            {suggestedQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => setInputMessage(question)}
                className="text-xs bg-white hover:bg-gray-100 border border-gray-200 rounded-full px-2 py-1 transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex space-x-2">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about the position, moves, or chess strategy..."
            className="flex-1 p-2 border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
            disabled={isLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}