/**
 * Enhanced DevOps Voice Assistant
 * Integrates RAG knowledge base with streaming voice pipeline
 *
 * Features:
 * - Traditional chat mode (text + manual voice)
 * - Streaming voice mode (automatic VAD + real-time conversation)
 * - DevOps-specific prompts and context
 * - Tool category filtering
 * - Conversation history sync
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, MessageSquare, Bot, Zap, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VoiceActivityDetector, type VADCallbacks } from '@/lib/vadService';
import { AudioChunker, type AudioChunk } from '@/lib/audioChunker';
import { StreamingSTTClient, type StreamingSTTTranscription } from '@/lib/streamingSTT';
import { StreamingLLMClient, type StreamingLLMToken } from '@/lib/streamingLLM';
import { StreamingTTSClient, AudioPlaybackQueue } from '@/lib/streamingTTS';
import { DevOpsChatbot } from '@/components/DevOpsChatbot';
import { logger } from '@/lib/logger';

type AssistantMode = 'chat' | 'voice';
type VoiceState = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const DEVOPS_SYSTEM_PROMPT = `You are an expert DevOps AI assistant with deep knowledge of:
- Cloud platforms (AWS, Azure, GCP)
- Container orchestration (Kubernetes, Docker)
- CI/CD pipelines (Jenkins, GitLab, GitHub Actions, ArgoCD)
- Infrastructure as Code (Terraform, Ansible)
- Monitoring & Observability (Prometheus, Grafana, ELK)
- Security & Compliance (DevSecOps practices)

Keep responses concise, practical, and actionable. When explaining concepts:
- Use real-world examples
- Provide command examples where relevant
- Mention best practices
- Keep technical accuracy high

For voice conversations, keep responses under 3-4 sentences unless the user asks for detailed explanations.`;

export function DevOpsVoiceAssistant() {
  const [mode, setMode] = useState<AssistantMode>('chat');
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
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

  // Service instances
  const vadRef = useRef<VoiceActivityDetector | null>(null);
  const chunkerRef = useRef<AudioChunker | null>(null);
  const sttRef = useRef<StreamingSTTClient | null>(null);
  const llmRef = useRef<StreamingLLMClient | null>(null);
  const ttsRef = useRef<StreamingTTSClient | null>(null);
  const audioQueueRef = useRef<AudioPlaybackQueue | null>(null);

  /**
   * Initialize streaming voice services
   */
  const initializeVoiceServices = async () => {
    try {
      logger.info('[DevOpsVoice] Initializing voice services...');

      // 1. Audio Playback Queue
      audioQueueRef.current = new AudioPlaybackQueue({
        onComplete: () => {
          setVoiceState('idle');
        },
        onError: (err) => {
          logger.error('[DevOpsVoice] Audio error', { error: err });
          setError(`Audio error: ${err.message}`);
        },
      });

      // 2. Streaming TTS
      ttsRef.current = new StreamingTTSClient({}, {
        onAudioChunk: (chunk) => {
          audioQueueRef.current?.enqueue(chunk);
        },
        onStart: () => {
          setVoiceState('speaking');
        },
        onError: (err) => {
          logger.error('[DevOpsVoice] TTS error', { error: err });
          setError(`TTS error: ${err.message}`);
        },
      });

      // 3. Streaming LLM with DevOps context
      llmRef.current = new StreamingLLMClient({
        provider: 'ollama',
        model: 'llama2',
        systemPrompt: DEVOPS_SYSTEM_PROMPT,
        temperature: 0.7,
      }, {
        onStart: () => {
          setVoiceState('thinking');
          setCurrentResponse('');
          ttsRef.current?.start();
        },
        onToken: (token: StreamingLLMToken) => {
          setCurrentResponse(prev => prev + token.text);
        },
        onSentence: (sentence: string) => {
          ttsRef.current?.sendText(sentence, true);
        },
        onComplete: (fullResponse: string) => {
          ttsRef.current?.finish();

          setMessages(prev => [...prev, {
            role: 'assistant',
            content: fullResponse,
            timestamp: Date.now(),
          }]);

          setConversationHistory(prev => [...prev, {
            role: 'assistant',
            content: fullResponse,
          }]);
        },
        onError: (err) => {
          logger.error('[DevOpsVoice] LLM error', { error: err });
          setError(`LLM error: ${err.message}`);
          setVoiceState('idle');
        },
      });

      // 4. Streaming STT
      sttRef.current = new StreamingSTTClient({
        provider: 'whisper',
        interimResults: true,
      }, {
        onTranscription: (transcription: StreamingSTTTranscription) => {
          if (transcription.isFinal) {
            setCurrentTranscript(transcription.text);
            setPartialTranscript('');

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
            llmRef.current?.stream(transcription.text, conversationHistory);
          } else {
            setPartialTranscript(transcription.text);
          }
        },
        onError: (err) => {
          logger.error('[DevOpsVoice] STT error', { error: err });
          setError(`STT error: ${err.message}`);
          setVoiceState('idle');
        },
      });

      // 5. Audio Chunker
      chunkerRef.current = new AudioChunker({
        chunkDurationMs: 200,
        sampleRate: 16000,
      }, {
        onChunk: async (chunk: AudioChunk) => {
          await sttRef.current?.sendChunk(chunk);
        },
      });

      // 6. VAD
      const vadCallbacks: VADCallbacks = {
        onSpeechStart: async () => {
          logger.info('[DevOpsVoice] Speech detected');
          setVoiceState('listening');
          setCurrentTranscript('');
          setPartialTranscript('');
          setCurrentResponse('');

          // Stop any ongoing TTS
          audioQueueRef.current?.stop();
          ttsRef.current?.stop();

          await sttRef.current?.start();
          await chunkerRef.current?.start();
        },
        onSpeechEnd: async () => {
          logger.info('[DevOpsVoice] Speech ended');
          setVoiceState('transcribing');

          await chunkerRef.current?.stop();
          await sttRef.current?.end();
        },
        onVolumeChange: (vol: number) => {
          setVolume(vol);
        },
        onError: (err) => {
          logger.error('[DevOpsVoice] VAD error', { error: err });
          setError(`VAD error: ${err.message}`);
        },
      };

      vadRef.current = new VoiceActivityDetector({
        energyThreshold: 0.01,
        silenceDuration: 1500,
      }, vadCallbacks);

      logger.info('[DevOpsVoice] Voice services initialized');
    } catch (err) {
      logger.error('[DevOpsVoice] Initialization error', { error: err });
      setError(err instanceof Error ? err.message : 'Initialization failed');
      throw err;
    }
  };

  /**
   * Start voice mode
   */
  const startVoiceMode = async () => {
    try {
      setError(null);
      await initializeVoiceServices();
      await vadRef.current?.start();
      setIsActive(true);
      setVoiceState('idle');
      logger.info('[DevOpsVoice] Voice mode started');
    } catch (err) {
      logger.error('[DevOpsVoice] Failed to start', { error: err });
      setError(err instanceof Error ? err.message : 'Failed to start voice mode');
    }
  };

  /**
   * Stop voice mode
   */
  const stopVoiceMode = async () => {
    try {
      await vadRef.current?.stop();
      await chunkerRef.current?.stop();
      await sttRef.current?.end();
      llmRef.current?.stop();
      await ttsRef.current?.stop();
      audioQueueRef.current?.stop();

      setIsActive(false);
      setVoiceState('idle');
      logger.info('[DevOpsVoice] Voice mode stopped');
    } catch (err) {
      logger.error('[DevOpsVoice] Failed to stop', { error: err });
    }
  };

  /**
   * Handle mode switch
   */
  const handleModeChange = async (newMode: AssistantMode) => {
    if (newMode === mode) return;

    // Stop voice mode if switching away
    if (mode === 'voice' && isActive) {
      await stopVoiceMode();
    }

    setMode(newMode);
  };

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (isActive) {
        stopVoiceMode();
      }
    };
  }, [isActive]);

  /**
   * Get state badge
   */
  const getStateBadge = () => {
    if (!isActive) return null;

    const stateConfig = {
      idle: { label: 'Idle', color: 'bg-gray-500' },
      listening: { label: 'Listening', color: 'bg-green-500 animate-pulse' },
      transcribing: { label: 'Transcribing', color: 'bg-blue-500' },
      thinking: { label: 'Thinking', color: 'bg-yellow-500 animate-pulse' },
      speaking: { label: 'Speaking', color: 'bg-purple-500 animate-pulse' },
    };

    const config = stateConfig[voiceState];

    return (
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${config.color}`} />
        <span className="text-xs text-muted-foreground">{config.label}</span>
      </div>
    );
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            DevOps AI Assistant
          </CardTitle>

          <Tabs value={mode} onValueChange={(v) => handleModeChange(v as AssistantMode)}>
            <TabsList>
              <TabsTrigger value="chat" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Chat
              </TabsTrigger>
              <TabsTrigger value="voice" className="flex items-center gap-2">
                <Mic className="w-4 h-4" />
                Voice
                <Badge variant="outline" className="ml-1 text-[10px] px-1">
                  <Zap className="w-2 h-2" />
                </Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={mode} className="space-y-4">
          {/* Chat Mode */}
          <TabsContent value="chat" className="mt-0">
            <DevOpsChatbot />
          </TabsContent>

          {/* Voice Mode */}
          <TabsContent value="voice" className="mt-0 space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              {/* Controls */}
              <div className="flex items-center justify-between">
                <Button
                  onClick={isActive ? stopVoiceMode : startVoiceMode}
                  variant={isActive ? 'destructive' : 'default'}
                  className="w-full"
                >
                  {isActive ? (
                    <>
                      <MicOff className="mr-2 h-4 w-4" />
                      Stop Voice Mode
                    </>
                  ) : (
                    <>
                      <Mic className="mr-2 h-4 w-4" />
                      Start Voice Mode
                    </>
                  )}
                </Button>
              </div>

              {/* Status */}
              {isActive && (
                <div className="space-y-3">
                  {/* State Badge */}
                  <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                    <span className="text-sm font-medium">Status</span>
                    {getStateBadge()}
                  </div>

                  {/* Volume */}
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

                  {/* Live Transcription */}
                  {(voiceState === 'listening' || voiceState === 'transcribing') && (
                    <div className="p-4 bg-secondary rounded-lg">
                      <div className="text-xs text-muted-foreground mb-1">You're saying:</div>
                      <p className="text-sm">
                        {currentTranscript || partialTranscript || (
                          <span className="text-muted-foreground italic">Listening...</span>
                        )}
                      </p>
                    </div>
                  )}

                  {/* AI Response */}
                  {(voiceState === 'thinking' || voiceState === 'speaking') && currentResponse && (
                    <div className="p-4 bg-primary/10 rounded-lg">
                      <div className="text-xs text-muted-foreground mb-1">AI Response:</div>
                      <p className="text-sm">{currentResponse}</p>
                    </div>
                  )}

                  {/* Recent Messages */}
                  {messages.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">Recent Conversation</div>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {messages.slice(-5).map((msg, idx) => (
                          <div
                            key={idx}
                            className={`p-2 rounded-lg text-sm ${
                              msg.role === 'user'
                                ? 'bg-secondary ml-8'
                                : 'bg-primary/10 mr-8'
                            }`}
                          >
                            <div className="text-xs font-medium mb-1">
                              {msg.role === 'user' ? 'You' : 'AI'}
                            </div>
                            <p className="text-xs">{msg.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!isActive && (
                <div className="text-center py-8 text-muted-foreground">
                  <Mic className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Click "Start Voice Mode" to begin a voice conversation</p>
                  <p className="text-xs mt-1">The assistant will automatically detect when you speak</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
