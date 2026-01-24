/**
 * Complete Voice AI Pipeline Demo
 * End-to-end streaming voice conversation
 *
 * Pipeline:
 * User speaks → VAD detects → STT transcribes → LLM generates → TTS speaks
 *
 * All components work in REAL-TIME with streaming:
 * - VAD: 50-100ms detection
 * - STT: 500-1000ms transcription
 * - LLM: 100-300ms first token
 * - TTS: 100-200ms first audio chunk
 *
 * Target: <500ms end-to-end latency
 */

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mic, MicOff, Volume2, VolumeX, Activity, Zap, MessageSquare } from 'lucide-react';
import { VoiceActivityDetector, type VADCallbacks } from '@/lib/vadService';
import { AudioChunker, type AudioChunk } from '@/lib/audioChunker';
import { StreamingSTTClient, type StreamingSTTTranscription } from '@/lib/streamingSTT';
import { StreamingLLMClient, type StreamingLLMToken } from '@/lib/streamingLLM';
import { StreamingTTSClient, AudioPlaybackQueue } from '@/lib/streamingTTS';
import { logger } from '@/lib/logger';

type PipelineState = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface LatencyMetrics {
  vadDetection: number;
  sttTranscription: number;
  llmFirstToken: number;
  llmComplete: number;
  ttsFirstAudio: number;
  endToEnd: number;
}

export function VAPICompleteDemo() {
  // State
  const [state, setState] = useState<PipelineState>('idle');
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real-time displays
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [partialTranscript, setPartialTranscript] = useState('');
  const [currentResponse, setCurrentResponse] = useState('');
  const [volume, setVolume] = useState(0);

  // Conversation
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationHistory, setConversationHistory] = useState<Array<{role: string, content: string}>>([]);

  // Metrics
  const [metrics, setMetrics] = useState<Partial<LatencyMetrics>>({});
  const [tokenCount, setTokenCount] = useState(0);

  // Service instances
  const vadRef = useRef<VoiceActivityDetector | null>(null);
  const chunkerRef = useRef<AudioChunker | null>(null);
  const sttRef = useRef<StreamingSTTClient | null>(null);
  const llmRef = useRef<StreamingLLMClient | null>(null);
  const ttsRef = useRef<StreamingTTSClient | null>(null);
  const audioQueueRef = useRef<AudioPlaybackQueue | null>(null);

  // Timing refs
  const speechStartTime = useRef<number>(0);
  const sttStartTime = useRef<number>(0);
  const llmStartTime = useRef<number>(0);
  const ttsStartTime = useRef<number>(0);

  /**
   * Initialize all services
   */
  const initializeServices = async () => {
    try {
      logger.info('[VAPIComplete] Initializing services...');

      // 1. Create Audio Playback Queue
      audioQueueRef.current = new AudioPlaybackQueue({
        onComplete: () => {
          logger.debug('[VAPIComplete] Audio playback complete');
          setState('idle');
        },
        onError: (err) => {
          logger.error('[VAPIComplete] Audio playback error', { error: err });
          setError(`Audio playback error: ${err.message}`);
        },
      });

      // 2. Create Streaming TTS Client
      ttsRef.current = new StreamingTTSClient({
        // Uses VITE_ELEVENLABS_API_KEY from env
      }, {
        onOpen: () => {
          logger.debug('[VAPIComplete] TTS WebSocket connected');
        },
        onAudioChunk: (chunk) => {
          // Record first audio chunk time
          if (!metrics.ttsFirstAudio && ttsStartTime.current) {
            const firstAudioLatency = Date.now() - ttsStartTime.current;
            setMetrics(prev => ({ ...prev, ttsFirstAudio: firstAudioLatency }));
            logger.info('[VAPIComplete] First audio chunk received', { latency: firstAudioLatency });
          }

          // Enqueue audio for playback
          audioQueueRef.current?.enqueue(chunk);
        },
        onStart: () => {
          setState('speaking');
          logger.debug('[VAPIComplete] TTS synthesis started');
        },
        onComplete: () => {
          logger.debug('[VAPIComplete] TTS synthesis complete');
        },
        onError: (err) => {
          logger.error('[VAPIComplete] TTS error', { error: err });
          setError(`TTS error: ${err.message}`);
        },
      });

      // 3. Create Streaming LLM Client
      llmRef.current = new StreamingLLMClient({
        provider: 'ollama',
        model: 'llama2',
        systemPrompt: 'You are a helpful DevOps AI assistant. Keep responses concise and natural.',
        temperature: 0.7,
      }, {
        onStart: () => {
          setState('thinking');
          llmStartTime.current = Date.now();
          ttsStartTime.current = Date.now();
          setCurrentResponse('');
          setTokenCount(0);

          // Start TTS WebSocket connection
          ttsRef.current?.start();
        },
        onToken: (token: StreamingLLMToken) => {
          // Record first token time
          if (token.index === 0 && llmStartTime.current) {
            const firstTokenLatency = Date.now() - llmStartTime.current;
            setMetrics(prev => ({ ...prev, llmFirstToken: firstTokenLatency }));
            logger.info('[VAPIComplete] First LLM token received', { latency: firstTokenLatency });
          }

          setCurrentResponse(prev => prev + token.text);
          setTokenCount(prev => prev + 1);
        },
        onSentence: (sentence: string) => {
          // Send complete sentences to TTS immediately
          logger.debug('[VAPIComplete] Sentence ready for TTS', { sentence: sentence.substring(0, 50) });
          ttsRef.current?.sendText(sentence, true);
        },
        onComplete: (fullResponse: string) => {
          const llmCompleteLatency = Date.now() - llmStartTime.current;
          setMetrics(prev => ({ ...prev, llmComplete: llmCompleteLatency }));

          // Calculate end-to-end latency
          if (speechStartTime.current) {
            const endToEndLatency = Date.now() - speechStartTime.current;
            setMetrics(prev => ({ ...prev, endToEnd: endToEndLatency }));
            logger.info('[VAPIComplete] End-to-end latency', { latency: endToEndLatency });
          }

          // Finish TTS
          ttsRef.current?.finish();

          // Add to conversation
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: fullResponse,
            timestamp: Date.now(),
          }]);

          setConversationHistory(prev => [...prev, {
            role: 'assistant',
            content: fullResponse,
          }]);

          logger.info('[VAPIComplete] LLM response complete', {
            tokens: tokenCount,
            latency: llmCompleteLatency,
          });
        },
        onError: (err) => {
          logger.error('[VAPIComplete] LLM error', { error: err });
          setError(`LLM error: ${err.message}`);
          setState('idle');
        },
      });

      // 4. Create Streaming STT Client
      sttRef.current = new StreamingSTTClient({
        provider: 'whisper',
        interimResults: true,
        punctuate: true,
      }, {
        onTranscription: (transcription: StreamingSTTTranscription) => {
          if (transcription.isFinal) {
            setCurrentTranscript(transcription.text);
            setPartialTranscript('');

            // Record STT latency
            if (sttStartTime.current) {
              const sttLatency = Date.now() - sttStartTime.current;
              setMetrics(prev => ({ ...prev, sttTranscription: sttLatency }));
              logger.info('[VAPIComplete] STT transcription complete', { latency: sttLatency });
            }

            // Add to conversation
            setMessages(prev => [...prev, {
              role: 'user',
              content: transcription.text,
              timestamp: Date.now(),
            }]);

            setConversationHistory(prev => [...prev, {
              role: 'user',
              content: transcription.text,
            }]);

            // Send to LLM
            logger.debug('[VAPIComplete] Sending to LLM', { text: transcription.text });
            llmRef.current?.stream(transcription.text, conversationHistory);
          } else {
            setPartialTranscript(transcription.text);
          }
        },
        onError: (err) => {
          logger.error('[VAPIComplete] STT error', { error: err });
          setError(`STT error: ${err.message}`);
          setState('idle');
        },
      });

      // 5. Create Audio Chunker
      chunkerRef.current = new AudioChunker({
        chunkDurationMs: 200,
        sampleRate: 16000,
        channels: 1,
      }, {
        onChunk: async (chunk: AudioChunk) => {
          // Send chunk to STT
          await sttRef.current?.sendChunk(chunk);
        },
        onError: (err) => {
          logger.error('[VAPIComplete] Chunker error', { error: err });
          setError(`Chunker error: ${err.message}`);
        },
      });

      // 6. Create VAD
      const vadCallbacks: VADCallbacks = {
        onSpeechStart: async () => {
          logger.info('[VAPIComplete] Speech detected - starting pipeline');
          speechStartTime.current = Date.now();
          sttStartTime.current = Date.now();

          // Record VAD detection time
          const vadLatency = Date.now() - speechStartTime.current;
          setMetrics({ vadDetection: vadLatency });

          setState('listening');
          setCurrentTranscript('');
          setPartialTranscript('');
          setCurrentResponse('');

          // Stop any ongoing TTS playback
          audioQueueRef.current?.stop();
          ttsRef.current?.stop();

          // Start STT and chunking
          await sttRef.current?.start();
          await chunkerRef.current?.start();
        },
        onSpeechEnd: async () => {
          logger.info('[VAPIComplete] Speech ended - finalizing transcription');
          setState('transcribing');

          // Stop chunking and finalize STT
          await chunkerRef.current?.stop();
          await sttRef.current?.end();
        },
        onVolumeChange: (vol: number) => {
          setVolume(vol);
        },
        onError: (err) => {
          logger.error('[VAPIComplete] VAD error', { error: err });
          setError(`VAD error: ${err.message}`);
        },
      };

      vadRef.current = new VoiceActivityDetector({
        energyThreshold: 0.01,
        silenceDuration: 1500,
        minSpeechDuration: 500,
      }, vadCallbacks);

      logger.info('[VAPIComplete] All services initialized');
    } catch (err) {
      logger.error('[VAPIComplete] Initialization error', { error: err });
      setError(err instanceof Error ? err.message : 'Initialization failed');
      throw err;
    }
  };

  /**
   * Start voice assistant
   */
  const startAssistant = async () => {
    try {
      setError(null);
      setMetrics({});

      await initializeServices();
      await vadRef.current?.start();

      setIsActive(true);
      setState('idle');
      logger.info('[VAPIComplete] Voice assistant started');
    } catch (err) {
      logger.error('[VAPIComplete] Failed to start', { error: err });
      setError(err instanceof Error ? err.message : 'Failed to start assistant');
    }
  };

  /**
   * Stop voice assistant
   */
  const stopAssistant = async () => {
    try {
      // Stop all services
      await vadRef.current?.stop();
      await chunkerRef.current?.stop();
      await sttRef.current?.end();
      llmRef.current?.stop();
      await ttsRef.current?.stop();
      audioQueueRef.current?.stop();

      setIsActive(false);
      setState('idle');
      logger.info('[VAPIComplete] Voice assistant stopped');
    } catch (err) {
      logger.error('[VAPIComplete] Failed to stop', { error: err });
      setError(err instanceof Error ? err.message : 'Failed to stop assistant');
    }
  };

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (isActive) {
        stopAssistant();
      }
    };
  }, [isActive]);

  /**
   * Get state badge
   */
  const getStateBadge = () => {
    const stateConfig = {
      idle: { label: 'Idle', variant: 'secondary' as const, icon: MicOff },
      listening: { label: 'Listening', variant: 'default' as const, icon: Mic },
      transcribing: { label: 'Transcribing', variant: 'default' as const, icon: Activity },
      thinking: { label: 'Thinking', variant: 'default' as const, icon: Zap },
      speaking: { label: 'Speaking', variant: 'default' as const, icon: Volume2 },
    };

    const config = stateConfig[state];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  /**
   * Format latency
   */
  const formatLatency = (ms?: number) => {
    if (!ms) return '-';
    return `${ms}ms`;
  };

  return (
    <div className="space-y-4 p-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Complete Voice AI Pipeline
                {getStateBadge()}
              </CardTitle>
              <CardDescription>
                Real-time voice conversation with streaming STT, LLM, and TTS
              </CardDescription>
            </div>
            <Button
              onClick={isActive ? stopAssistant : startAssistant}
              variant={isActive ? 'destructive' : 'default'}
              size="lg"
            >
              {isActive ? (
                <>
                  <VolumeX className="mr-2 h-4 w-4" />
                  Stop Assistant
                </>
              ) : (
                <>
                  <Mic className="mr-2 h-4 w-4" />
                  Start Voice Assistant
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Volume Indicator */}
          {isActive && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Microphone Level</span>
                <span className="font-mono">{Math.round(volume * 100)}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-100"
                  style={{ width: `${volume * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Live Transcription */}
          {isActive && (state === 'listening' || state === 'transcribing') && (
            <div className="p-4 bg-secondary rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mic className="h-4 w-4" />
                <span>You're saying:</span>
              </div>
              <p className="text-lg">
                {currentTranscript || partialTranscript || (
                  <span className="text-muted-foreground italic">Listening...</span>
                )}
              </p>
            </div>
          )}

          {/* AI Response */}
          {isActive && (state === 'thinking' || state === 'speaking') && currentResponse && (
            <div className="p-4 bg-primary/10 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                <span>AI Response:</span>
                <Badge variant="outline" className="ml-auto">
                  {tokenCount} tokens
                </Badge>
              </div>
              <p className="text-lg">{currentResponse}</p>
            </div>
          )}

          {/* Latency Metrics */}
          {isActive && Object.keys(metrics).length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">VAD Detection</div>
                <div className="text-2xl font-bold">{formatLatency(metrics.vadDetection)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">STT Transcription</div>
                <div className="text-2xl font-bold">{formatLatency(metrics.sttTranscription)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">LLM First Token</div>
                <div className="text-2xl font-bold">{formatLatency(metrics.llmFirstToken)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">LLM Complete</div>
                <div className="text-2xl font-bold">{formatLatency(metrics.llmComplete)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">TTS First Audio</div>
                <div className="text-2xl font-bold">{formatLatency(metrics.ttsFirstAudio)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">End-to-End</div>
                <div className={`text-2xl font-bold ${
                  metrics.endToEnd && metrics.endToEnd < 500 ? 'text-green-600' :
                  metrics.endToEnd && metrics.endToEnd < 1000 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {formatLatency(metrics.endToEnd)}
                </div>
              </div>
            </div>
          )}

          {/* Conversation History */}
          {messages.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">Conversation History</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {messages.slice(-10).map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-secondary ml-12'
                        : 'bg-primary/10 mr-12'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium">
                        {msg.role === 'user' ? 'You' : 'AI'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm">{msg.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
