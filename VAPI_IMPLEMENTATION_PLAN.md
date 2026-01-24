# 🎯 Vapi.ai Implementation Plan

**Goal**: Build real-time voice conversation with **sub-500ms latency** like Vapi.ai

**Date**: 2026-01-24
**Current Latency**: 5-15 seconds (blocking pipeline)
**Target Latency**: <500ms (streaming pipeline)

---

## 📊 Current Architecture Analysis

### **Current Pipeline (Blocking - HIGH LATENCY)**

```
User clicks mic → Records full audio → Stops → Transcribes entire audio →
Wait for Ollama response → Generate full TTS audio → Play audio

Latency Breakdown:
┌─────────────────────────────────────────────────────────┐
│ User Speech:        2-5 seconds                         │
│ Recording Stop:     0.1 seconds                         │
│ Whisper STT:        1-3 seconds (batch processing)      │
│ Ollama LLM:         2-8 seconds (full response)         │
│ ElevenLabs TTS:     1-2 seconds (full audio generation) │
│ TOTAL:             6-18 seconds ❌                       │
└─────────────────────────────────────────────────────────┘
```

**Problems**:
1. ❌ Batch processing - waits for complete audio before starting
2. ❌ No streaming - each step must fully complete before next starts
3. ❌ No Voice Activity Detection (VAD) - user must manually start/stop
4. ❌ No interruption - AI speaks entire response even if irrelevant
5. ❌ High perceived latency - feels slow and unnatural

---

## 🚀 Target Architecture (Vapi.ai-style - LOW LATENCY)

### **Streaming Pipeline (Real-time - SUB-500MS)**

```
Continuous audio stream → VAD detects speech → Stream to STT →
Partial transcriptions → Stream to LLM → Token-by-token response →
Stream to TTS → Play audio chunks immediately

Latency Breakdown:
┌─────────────────────────────────────────────────────────┐
│ VAD Detection:      50-100ms (real-time)                │
│ STT Streaming:      100-200ms (chunks, not full audio)  │
│ LLM Streaming:      100-200ms (first tokens)            │
│ TTS Streaming:      100-200ms (first audio chunk)       │
│ TOTAL:             350-700ms ✅ (sub-1s target)          │
└─────────────────────────────────────────────────────────┘
```

**Benefits**:
1. ✅ Real-time processing - starts before user finishes speaking
2. ✅ Streaming - all components process in parallel
3. ✅ VAD - automatically detects speech start/end
4. ✅ Interruption - user can cut off AI anytime
5. ✅ Natural conversation - feels like talking to a human

---

## 🏗️ Implementation Plan

### **Phase 1: Voice Activity Detection (VAD)** - CURRENT TASK

**Goal**: Automatically detect when user starts/stops speaking

**Implementation**:
1. Use Web Audio API `AnalyserNode` for real-time audio analysis
2. Calculate RMS (Root Mean Square) energy level
3. Threshold-based VAD algorithm:
   - Energy > threshold → Speech detected
   - Energy < threshold for 500ms → Speech ended
4. Eliminate need for manual mic button clicks

**Files to create**:
- `src/lib/vadService.ts` - Voice Activity Detection
- `src/lib/audioProcessor.ts` - Real-time audio processing

**Expected latency improvement**: 50-100ms detection time

---

### **Phase 2: Streaming STT (Speech-to-Text)**

**Goal**: Process audio chunks in real-time, not entire audio file

**Current**: Batch processing - wait for full audio
**Target**: Streaming chunks - process as audio arrives

**Options**:

**Option A: Whisper Streaming (Faster-Whisper-Server)**
- Use WebSocket connection to Whisper
- Send audio chunks (100-200ms of audio)
- Receive partial transcriptions
- Latency: 100-200ms per chunk

**Option B: Deepgram/AssemblyAI (Cloud)**
- WebSocket streaming STT
- Industry-leading latency (50-150ms)
- Costs: $0.0043/min (Deepgram)
- More reliable than self-hosted

**Recommendation**: Start with Option A (self-hosted), migrate to B if needed

**Files to create**:
- `src/lib/streamingSTT.ts` - Streaming STT service
- `src/lib/audioChunker.ts` - Chunk audio for streaming

**Expected latency**: 100-200ms (vs current 1-3s)

---

### **Phase 3: Streaming LLM Responses**

**Goal**: Generate response tokens in real-time, not wait for full response

**Current**: Ollama generates full response (2-8s)
**Target**: Stream tokens as they're generated (100-200ms first token)

**Implementation**:
```typescript
// Ollama already supports streaming!
const response = await fetch(`${ollamaUrl}/api/chat`, {
  method: "POST",
  body: JSON.stringify({
    model: "llama2",
    messages: [...],
    stream: true, // ← Enable streaming
  }),
});

// Read stream
const reader = response.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  // Process each token immediately
  const token = parseToken(value);
  sendToTTS(token); // Send to TTS as soon as available
}
```

**Files to modify**:
- `src/lib/ollamaService.ts` - Add streaming support
- `src/lib/voiceAgent.ts` - Handle streaming responses

**Expected latency**: 100-200ms first token (vs 2-8s full response)

---

### **Phase 4: Streaming TTS (Text-to-Speech)**

**Goal**: Generate and play audio chunks in real-time

**Current**: ElevenLabs batch - wait for full audio (1-2s)
**Target**: ElevenLabs streaming WebSocket (100-200ms first chunk)

**Implementation**:
```typescript
// ElevenLabs WebSocket Streaming API
const ws = new WebSocket(
  `wss://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream-input?model_id=eleven_turbo_v2`
);

ws.onopen = () => {
  // Send API key
  ws.send(JSON.stringify({
    text: " ",
    voice_settings: {...},
    xi_api_key: apiKey,
  }));
};

// Send text tokens as they arrive from LLM
function sendToken(token: string) {
  ws.send(JSON.stringify({
    text: token,
    try_trigger_generation: true,
  }));
}

// Receive audio chunks
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.audio) {
    const audioChunk = base64ToArrayBuffer(data.audio);
    playAudioChunk(audioChunk); // Play immediately
  }
};

// Signal end of text
function finishSpeaking() {
  ws.send(JSON.stringify({ text: "" }));
}
```

**Files to create**:
- `src/lib/streamingTTS.ts` - ElevenLabs WebSocket streaming
- `src/lib/audioPlayer.ts` - Real-time audio playback queue

**Expected latency**: 100-200ms first audio chunk

---

### **Phase 5: Voice Agent State Machine**

**Goal**: Manage conversation flow with proper state transitions

**States**:
```
┌─────────┐
│  IDLE   │ ← Not speaking, waiting for user
└────┬────┘
     │ VAD detects speech
     v
┌──────────┐
│LISTENING │ ← Recording user speech
└────┬─────┘
     │ VAD detects silence (500ms)
     v
┌──────────┐
│THINKING  │ ← Processing (STT → LLM)
└────┬─────┘
     │ First LLM token received
     v
┌──────────┐
│SPEAKING  │ ← AI responding (TTS playing)
└────┬─────┘
     │ TTS finished OR user interrupts
     v
┌─────────┐
│  IDLE   │
└─────────┘
```

**Interruption Handling**:
- User speech detected during SPEAKING → Interrupt immediately
- Stop TTS playback
- Clear LLM stream
- Return to LISTENING state

**Files to create**:
- `src/lib/voiceAgentStateMachine.ts` - State management
- `src/lib/conversationManager.ts` - Conversation history

---

### **Phase 6: Real-time Voice Pipeline Integration**

**Goal**: Connect all streaming components into one cohesive pipeline

**Architecture**:
```typescript
class VapiLikeVoiceAgent {
  private vad: VoiceActivityDetector;
  private stt: StreamingSTT;
  private llm: StreamingLLM;
  private tts: StreamingTTS;
  private stateMachine: VoiceAgentStateMachine;

  async start() {
    // 1. Start continuous audio capture
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    // 2. Set up VAD
    this.vad.onSpeechStart = () => {
      this.stateMachine.transition('LISTENING');
      this.stt.startStream();
    };

    this.vad.onSpeechEnd = async () => {
      this.stateMachine.transition('THINKING');
      const transcript = await this.stt.endStream();

      // 3. Stream to LLM
      this.llm.streamResponse(transcript, (token) => {
        // 4. Send each token to TTS
        this.tts.sendToken(token);
      });

      this.stateMachine.transition('SPEAKING');
    };

    // 5. Handle interruptions
    this.vad.onSpeechStart = () => {
      if (this.stateMachine.is('SPEAKING')) {
        this.interrupt();
      }
    };

    // 6. Start processing
    this.vad.start(stream);
  }

  interrupt() {
    this.tts.stop();
    this.llm.cancelStream();
    this.stateMachine.transition('LISTENING');
  }
}
```

**Files to create**:
- `src/lib/vapiLikeAgent.ts` - Main agent orchestrator

---

## 📊 Latency Comparison

### **Before (Current)**
```
User stops speaking ──────────────────────────────┐
                                                  │ 6-18 seconds
AI starts speaking ───────────────────────────────┘
```

### **After (Vapi-style)**
```
User starts speaking ──┐
                       │ 350-700ms
AI starts speaking ────┘
(overlaps with user!)
```

---

## 🛠️ Technology Stack

| Component | Current | Vapi-style | Notes |
|-----------|---------|------------|-------|
| **STT** | Whisper (batch) | Whisper (streaming) or Deepgram | WebSocket streaming |
| **LLM** | Ollama (batch) | Ollama (streaming) | Already supported! |
| **TTS** | ElevenLabs (batch) | ElevenLabs (streaming) | WebSocket API |
| **VAD** | Manual button | Web Audio API | Automatic detection |
| **Audio** | MediaRecorder | AudioWorklet | Real-time processing |
| **State** | None | State machine | Conversation management |

---

## 📈 Implementation Timeline

### **Week 1: Foundation**
- [x] Analyze current architecture
- [ ] Implement VAD (Voice Activity Detection)
- [ ] Create audio chunking pipeline
- [ ] Test VAD accuracy

### **Week 2: Streaming STT**
- [ ] Implement streaming Whisper client
- [ ] Test with chunked audio
- [ ] Measure latency improvements
- [ ] Fallback to Deepgram if needed

### **Week 3: Streaming LLM + TTS**
- [ ] Add Ollama streaming support
- [ ] Implement ElevenLabs WebSocket streaming
- [ ] Build audio playback queue
- [ ] Test end-to-end streaming

### **Week 4: State Machine + Polish**
- [ ] Build voice agent state machine
- [ ] Implement interruption handling
- [ ] Add conversation persistence
- [ ] Optimize for sub-500ms latency

---

## 🎯 Success Metrics

### **Latency Targets**:
- ✅ VAD detection: <100ms
- ✅ STT first word: <200ms
- ✅ LLM first token: <200ms
- ✅ TTS first audio: <200ms
- ✅ **Total (speech → response): <500ms**

### **Quality Targets**:
- ✅ Interruption works 95%+ of time
- ✅ VAD accuracy: 90%+ (minimal false positives)
- ✅ Natural conversation flow
- ✅ No audio glitches or dropouts

---

## 💰 Cost Considerations

### **Self-Hosted (Current)**:
- Whisper STT: FREE (self-hosted)
- Ollama LLM: FREE (self-hosted)
- ElevenLabs TTS: $5-22/month (30k-100k characters)
- **Total: $5-22/month**

### **With Cloud STT (Optional)**:
- Deepgram STT: $0.0043/min (~$10-30/month for moderate use)
- Ollama LLM: FREE
- ElevenLabs TTS: $5-22/month
- **Total: $15-52/month**

---

## 🚀 Next Steps

1. **NOW**: Implement VAD for automatic speech detection
2. **Next**: Add streaming STT with chunked audio
3. **Then**: Implement LLM streaming (Ollama)
4. **After**: Add ElevenLabs streaming TTS
5. **Finally**: Build state machine and optimize latency

---

**Status**: Phase 1 (VAD) - IN PROGRESS
**Target Completion**: 4 weeks
**Expected Latency**: <500ms (10-30x improvement!)
