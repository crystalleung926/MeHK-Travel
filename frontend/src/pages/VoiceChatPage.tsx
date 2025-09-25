import React, { useState } from 'react';
import VoiceRecorder from '../components/chat/VoiceRecorder';
import { MessageCircle, Languages, Clock, CheckCircle, XCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface VoiceResult {
  user_id: string;
  session_id: string;
  timestamp: string;
  detected_language: string;
  confidence: string;
  original_text?: string;
  processed_text?: string;
  final_response?: string;
  voice_url?: string;
  is_complete: boolean;
  error?: string;
  conversation_history: Array<{ role: string; content: string }>;
}

const VoiceChatPage: React.FC = () => {
  const [voiceResults, setVoiceResults] = useState<VoiceResult[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [error, setError] = useState<string | null>(null);

  const handleVoiceProcessed = (result: VoiceResult) => {
    setVoiceResults(prev => [result, ...prev]);
    setError(null);
  };

  const handleError = (errorMessage: string) => {
    setError(errorMessage);
  };

  const clearResults = () => {
    setVoiceResults([]);
    setError(null);
  };

  const getLanguageDisplayName = (code: string) => {
    const languageMap: { [key: string]: string } = {
      'yue-HK': 'Cantonese',
      'zh-CN': 'Chinese (Simplified)',
      'zh-TW': 'Chinese (Traditional)',
      'en-US': 'English',
      'auto': 'Auto-detect'
    };
    return languageMap[code] || code;
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Multilingual Voice Chat
          </h1>
          <p className="text-gray-600">
            Speak in Cantonese, Chinese, or English - we'll understand and respond!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Voice Recorder Section */}
          <div className="space-y-6">
            {/* Language Selection */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Languages className="w-5 h-5 mr-2" />
                Language Settings
              </h3>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="auto">Auto-detect Language</option>
                <option value="cantonese">Cantonese (粵語)</option>
                <option value="chinese">Chinese (中文)</option>
                <option value="english">English</option>
              </select>
              <p className="text-sm text-gray-500 mt-2">
                Select your preferred language or let the system auto-detect
              </p>
            </div>

            {/* Voice Recorder */}
            <VoiceRecorder
              onVoiceProcessed={handleVoiceProcessed}
              onError={handleError}
              language={selectedLanguage}
              userId="user123"
              sessionId="session456"
            />

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <XCircle className="w-5 h-5 text-red-500 mr-2" />
                  <span className="text-red-700">{error}</span>
                </div>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Results Header */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Voice Processing Results
                </h3>
                <button
                  onClick={clearResults}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Clear All
                </button>
              </div>
              <p className="text-sm text-gray-600">
                {voiceResults.length} {voiceResults.length === 1 ? 'result' : 'results'}
              </p>
            </div>

            {/* Results List */}
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {voiceResults.length === 0 ? (
                <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                  <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No voice recordings processed yet</p>
                  <p className="text-sm text-gray-400 mt-2">
                    Record your voice using the recorder on the left
                  </p>
                </div>
              ) : (
                voiceResults.map((result, index) => (
                  <div key={index} className="bg-white rounded-lg shadow-lg p-6">
                    {/* Result Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        {result.is_complete ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <Clock className="w-5 h-5 text-yellow-500" />
                        )}
                        <span className="font-medium">
                          {result.is_complete ? 'Completed' : 'Processing'}
                        </span>
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(result.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    {/* Language Detection */}
                    <div className="mb-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <Languages className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium">Detected Language:</span>
                        <span className="text-sm text-blue-600">
                          {getLanguageDisplayName(result.detected_language)}
                        </span>
                        <span className={`text-sm ${getConfidenceColor(result.confidence)}`}>
                          ({result.confidence} confidence)
                        </span>
                      </div>
                    </div>

                    {/* Original Text (if available) */}
                    {result.original_text && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Original Transcription:</h4>
                        <p className="text-sm bg-gray-50 p-3 rounded border">
                          {result.original_text}
                        </p>
                      </div>
                    )}

                    {/* Processed Text */}
                    {result.processed_text && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Processed Text:</h4>
                        <p className="text-sm bg-blue-50 p-3 rounded border">
                          {result.processed_text}
                        </p>
                      </div>
                    )}

                    {/* Final Response */}
                    {result.final_response && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">AI Response:</h4>
                        <div className="text-sm bg-green-50 p-3 rounded border">
                          <div className="prose prose-sm max-w-none">
                            <ReactMarkdown 
                              remarkPlugins={[remarkGfm]}
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                                li: ({ children }) => <li className="mb-1">{children}</li>,
                                strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                                em: ({ children }) => <em className="italic">{children}</em>,
                                code: ({ children }) => <code className="bg-gray-200 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                                pre: ({ children }) => <pre className="bg-gray-200 p-2 rounded text-xs font-mono overflow-x-auto">{children}</pre>,
                                blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic">{children}</blockquote>,
                                h1: ({ children }) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
                                h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
                                h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                              }}
                            >
                              {result.final_response}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Error Display */}
                    {result.error && (
                      <div className="bg-red-50 border border-red-200 rounded p-3">
                        <p className="text-sm text-red-700">{result.error}</p>
                      </div>
                    )}

                    {/* Voice URL (if available) */}
                    {result.voice_url && (
                      <div className="mt-4">
                        <audio controls className="w-full">
                          <source src={result.voice_url} type="audio/mpeg" />
                          Your browser does not support the audio element.
                        </audio>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">How to Use</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-blue-800">
            <div>
              <h4 className="font-medium mb-2">1. Select Language</h4>
              <p>Choose your preferred language or let the system auto-detect</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">2. Record Voice</h4>
              <p>Click "Start Recording" and speak clearly into your microphone</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">3. Process & View</h4>
              <p>Upload your recording to see the transcription and AI response</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceChatPage;
