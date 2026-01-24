# 🎙️ Vapi.ai-Like Voice Agent Architecture

**Project:** DevOps Voice Companion - Vapi.ai Clone
**Date:** 2026-01-23
**Goal:** Build a production-grade voice AI platform similar to Vapi.ai

---

## 🎯 What is Vapi.ai?

Vapi.ai provides:
1. **Real-time voice conversations** with AI agents
2. **Phone number integration** (inbound/outbound calls)
3. **Function calling** (AI can execute actions)
4. **Voice agent dashboard** (manage agents, view analytics)
5. **WebRTC voice** (browser-based calls)
6. **Custom voices** (multiple TTS providers)
7. **Conversation logs** (transcripts, recordings)
8. **API-first design** (integrate with any app)

---

## ✅ What You Already Have

Your current setup has most Vapi.ai components:

| Component | Your Stack | Vapi.ai Equivalent |
|-----------|------------|-------------------|
| **Speech-to-Text** | ✅ Whisper STT | Deepgram/AssemblyAI |
| **Text-to-Speech** | ✅ ElevenLabs | ElevenLabs |
| **Language Model** | ✅ Ollama (local) | OpenAI GPT-4 |
| **Real-time Audio** | ✅ LiveKit | Twilio/Daily.co |
| **Function Calling** | ✅ n8n + StackStorm | Custom functions |
| **Knowledge Base** | ✅ RAG System | Custom knowledge |
| **Web Interface** | ✅ React frontend | Dashboard |

**What's Missing:**
- 📞 Phone integration (Twilio)
- 🎛️ Agent management dashboard
- 📊 Analytics & logs
- 🔄 Streaming voice pipeline
- 🎨 Multi-agent support
- 📝 Conversation persistence

---

## 🏗️ Architecture Design

### **High-Level Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                    USER INTERFACES                          │
├─────────────────────────────────────────────────────────────┤
│  Web Browser  │  Phone Call  │  Mobile App  │  API Client  │
└────────┬──────┴──────┬───────┴──────┬───────┴──────┬────────┘
         │             │              │              │
         v             v              v              v
┌─────────────────────────────────────────────────────────────┐
│                  VOICE GATEWAY LAYER                        │
├─────────────────────────────────────────────────────────────┤
│  LiveKit WebRTC  │  Twilio SIP  │  WebSocket  │  REST API  │
└────────┬──────────────┬────────────────┬──────────┬─────────┘
         │              │                │          │
         v              v                v          v
┌─────────────────────────────────────────────────────────────┐
│                 VOICE AGENT ORCHESTRATOR                    │
├─────────────────────────────────────────────────────────────┤
│  • Session Management                                       │
│  • Agent Routing                                            │
│  • State Machine (idle → listening → thinking → speaking)  │
│  • Interrupt Handling                                       │
│  • Context Management                                       │
└────────┬────────────────────────────────────────────────────┘
         │
         v
┌─────────────────────────────────────────────────────────────┐
│              VOICE PROCESSING PIPELINE                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐             │
│  │ Whisper  │──▶│  Ollama  │──▶│ ElevenLabs│             │
│  │   STT    │   │   LLM    │   │    TTS    │             │
│  └──────────┘   └──────────┘   └──────────┘             │
│                       │                                     │
│                       v                                     │
│              ┌─────────────────┐                          │
│              │ Function Calling │                          │
│              │  n8n + StackStorm│                          │
│              └─────────────────┘                          │
└─────────────────────────────────────────────────────────────┘
         │
         v
┌─────────────────────────────────────────────────────────────┐
│                    DATA & STORAGE LAYER                     │
├─────────────────────────────────────────────────────────────┤
│  • PostgreSQL (conversations, agents, users)                │
│  • S3/MinIO (audio recordings)                              │
│  • Redis (sessions, cache)                                  │
│  • Elasticsearch (logs, search)                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 Core Features to Implement

### **1. Real-Time Voice Pipeline** 🔥 CRITICAL

**Current:** Separate button clicks for record/send
**Target:** Continuous voice conversation like Vapi

**Implementation:**
```typescript
// Streaming voice pipeline
class VoiceAgentPipeline {
  private sttStream: WhisperStream;
  private llmStream: OllamaStream;
  private ttsStream: ElevenLabsStream;

  async startConversation() {
    // 1. Start STT stream (continuous listening)
    this.sttStream.on('transcript', async (text) => {
      // 2. Stream to LLM as words come in
      await this.llmStream.sendPartial(text);
    });

    // 3. Stream LLM response to TTS
    this.llmStream.on('token', async (token) => {
      await this.ttsStream.synthesize(token);
    });

    // 4. Play audio as it's generated
    this.ttsStream.on('audio', (chunk) => {
      this.audioPlayer.play(chunk);
    });
  }

  // Handle interruptions
  onUserSpeaking() {
    this.ttsStream.stop(); // Stop AI immediately
    this.llmStream.cancel(); // Cancel in-progress generation
  }
}
```

**Benefits:**
- ✅ Natural conversation flow
- ✅ Low latency (<500ms)
- ✅ Human-like interruptions
- ✅ Feels like talking to a person

---

### **2. Phone Integration (Twilio)** ☎️

**Feature:** Users can call a phone number and talk to AI

**Architecture:**
```
Phone Call → Twilio → WebSocket → Your Backend → Voice Agent
```

**Implementation:**
```typescript
// src/lib/twilioService.ts
export class TwilioVoiceService {
  // Receive incoming call
  async handleIncomingCall(req, res) {
    const twiml = new VoiceResponse();

    // Connect call to WebSocket stream
    const connect = twiml.connect();
    connect.stream({
      url: `wss://nexusops.voiceagent.finspot.in/voice-stream`,
      track: 'both_tracks' // Send and receive audio
    });

    res.type('text/xml');
    res.send(twiml.toString());
  }

  // Process WebSocket audio stream
  async handleWebSocket(ws) {
    ws.on('message', async (msg) => {
      const data = JSON.parse(msg);

      if (data.event === 'media') {
        // Convert μ-law to PCM
        const audioBuffer = this.convertAudio(data.media.payload);

        // Send to Whisper STT
        const transcript = await this.stt.transcribe(audioBuffer);

        // Send to LLM
        const response = await this.llm.chat(transcript);

        // Convert to TTS
        const audio = await this.tts.synthesize(response);

        // Send back to Twilio
        ws.send(JSON.stringify({
          event: 'media',
          media: { payload: audio }
        }));
      }
    });
  }
}
```

**Twilio Configuration:**
```bash
# Buy phone number
twilio phone-numbers:buy --country-code US --sms-enabled

# Configure webhook
twilio phone-numbers:update +1XXXXXXXXXX \
  --voice-url https://nexusops.voiceagent.finspot.in/api/twilio/voice
```

---

### **3. Agent Management Dashboard** 🎛️

**Feature:** Create, configure, and manage multiple voice agents

**UI Components:**

**Agent List:**
```typescript
interface VoiceAgent {
  id: string;
  name: string;
  description: string;
  voice: {
    provider: 'elevenlabs' | 'piper';
    voiceId: string;
    speed: number;
  };
  llm: {
    provider: 'ollama' | 'openai';
    model: string;
    temperature: number;
    systemPrompt: string;
  };
  functions: FunctionDefinition[];
  phoneNumbers: string[];
  webEnabled: boolean;
  createdAt: Date;
}
```

**Agent Builder UI:**
- Name & description
- Voice selection (preview voices)
- LLM configuration (model, temperature)
- System prompt editor (with examples)
- Function/tool selection
- Phone number assignment
- Test conversation

---

### **4. Function Calling / Tool Use** 🛠️

**Current:** n8n + StackStorm
**Enhanced:** Make it work like Vapi's function calling

**Implementation:**
```typescript
// Define functions the AI can call
const AGENT_FUNCTIONS = [
  {
    name: 'check_pod_status',
    description: 'Check the status of Kubernetes pods',
    parameters: {
      type: 'object',
      properties: {
        namespace: { type: 'string', description: 'K8s namespace' },
        podName: { type: 'string', description: 'Pod name or pattern' }
      },
      required: ['namespace']
    },
    handler: async (params) => {
      const result = await kubectl.getPods(params.namespace, params.podName);
      return result;
    }
  },
  {
    name: 'create_incident',
    description: 'Create a new incident in ITSM',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        severity: { type: 'string', enum: ['P1', 'P2', 'P3', 'P4'] },
        description: { type: 'string' }
      },
      required: ['title', 'severity']
    },
    handler: async (params) => {
      const incident = await n8n.createIncident(params);
      return { incidentId: incident.id, status: 'created' };
    }
  }
];

// LLM decides when to call functions
const response = await ollama.chat({
  messages: [...history, { role: 'user', content: userMessage }],
  functions: AGENT_FUNCTIONS,
  function_call: 'auto'
});

if (response.function_call) {
  // Execute the function
  const func = AGENT_FUNCTIONS.find(f => f.name === response.function_call.name);
  const result = await func.handler(JSON.parse(response.function_call.arguments));

  // Send result back to LLM
  const finalResponse = await ollama.chat({
    messages: [
      ...history,
      { role: 'user', content: userMessage },
      { role: 'function', name: func.name, content: JSON.stringify(result) }
    ]
  });

  return finalResponse;
}
```

---

### **5. Conversation Logging & Analytics** 📊

**Features:**
- Call recordings (audio files)
- Transcripts (searchable)
- Agent performance metrics
- User analytics

**Database Schema:**
```sql
-- Conversations table
CREATE TABLE conversations (
  id UUID PRIMARY KEY,
  agent_id UUID REFERENCES agents(id),
  user_id UUID,
  channel VARCHAR(20), -- 'web', 'phone', 'api'
  phone_number VARCHAR(20),
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  duration_seconds INT,
  status VARCHAR(20), -- 'active', 'completed', 'failed'
  recording_url TEXT,
  metadata JSONB
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id),
  role VARCHAR(20), -- 'user', 'assistant', 'function'
  content TEXT,
  audio_url TEXT,
  function_call JSONB,
  created_at TIMESTAMP
);

-- Agent analytics
CREATE TABLE agent_metrics (
  id UUID PRIMARY KEY,
  agent_id UUID REFERENCES agents(id),
  date DATE,
  total_conversations INT,
  avg_duration_seconds FLOAT,
  success_rate FLOAT,
  function_calls INT,
  errors INT
);
```

**Analytics Dashboard:**
- Total conversations
- Average call duration
- Most used functions
- Error rate
- User satisfaction (CSAT)

---

### **6. Streaming Response Generation** ⚡

**Current:** Wait for full response
**Target:** Stream words as they're generated

```typescript
export async function* streamOllamaResponse(
  messages: OllamaMessage[]
): AsyncGenerator<string, void, unknown> {
  const response = await fetch(`${ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3.1:8b',
      messages,
      stream: true // Enable streaming
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(Boolean);

    for (const line of lines) {
      const data = JSON.parse(line);
      if (data.message?.content) {
        yield data.message.content; // Stream each word/token
      }
    }
  }
}

// Usage in frontend
for await (const token of streamOllamaResponse(messages)) {
  // Synthesize and play audio immediately
  const audio = await synthesizeTTS(token);
  audioPlayer.play(audio);

  // Update UI in real-time
  setMessageText(prev => prev + token);
}
```

---

## 🚀 Implementation Roadmap

### **Phase 1: Enhanced Voice Pipeline** (1-2 days)

**Tasks:**
- [ ] Implement streaming STT (WebSocket to Whisper)
- [ ] Implement streaming LLM (Ollama stream mode)
- [ ] Implement streaming TTS (ElevenLabs stream)
- [ ] Add VAD (Voice Activity Detection) for interruptions
- [ ] Low-latency audio buffering

**Deliverables:**
- Natural voice conversation (talk, AI responds immediately)
- Interrupt AI mid-sentence
- <500ms latency

---

### **Phase 2: Phone Integration** (2-3 days)

**Tasks:**
- [ ] Set up Twilio account + buy phone number
- [ ] Implement Twilio WebSocket handler
- [ ] Audio format conversion (μ-law ↔ PCM)
- [ ] Test inbound calls
- [ ] Test outbound calls

**Deliverables:**
- Call +1-XXX-XXX-XXXX and talk to AI
- Audio quality matches web version

---

### **Phase 3: Agent Management** (3-4 days)

**Tasks:**
- [ ] Design agent database schema
- [ ] Build agent CRUD API
- [ ] Create agent builder UI
- [ ] Voice preview system
- [ ] Agent testing playground

**Deliverables:**
- Create multiple agents with different personalities
- Switch between agents on web/phone
- Test agents before deploying

---

### **Phase 4: Advanced Features** (5-7 days)

**Tasks:**
- [ ] Function calling framework
- [ ] Conversation logging (DB + S3)
- [ ] Analytics dashboard
- [ ] Agent performance metrics
- [ ] User authentication

**Deliverables:**
- Full-featured voice agent platform
- Production-ready monitoring
- API for external integrations

---

## 💻 Quick Start Implementation

### **File Structure**

```
src/
├── lib/
│   ├── voiceAgent/
│   │   ├── VoiceAgentPipeline.ts       # Core pipeline
│   │   ├── StreamingSTT.ts             # Whisper streaming
│   │   ├── StreamingLLM.ts             # Ollama streaming
│   │   ├── StreamingTTS.ts             # ElevenLabs streaming
│   │   ├── VoiceActivityDetection.ts   # VAD for interrupts
│   │   └── AgentOrchestrator.ts        # Session management
│   ├── twilio/
│   │   ├── TwilioVoiceService.ts       # Phone integration
│   │   ├── WebSocketHandler.ts         # Twilio WS stream
│   │   └── AudioConverter.ts           # μ-law conversion
│   └── agents/
│       ├── AgentManager.ts             # Agent CRUD
│       ├── FunctionRegistry.ts         # Function calling
│       └── ConversationLogger.ts       # Logging
├── components/
│   ├── VoiceAgentChat.tsx              # Enhanced voice UI
│   ├── AgentDashboard.tsx              # Agent management
│   ├── AgentBuilder.tsx                # Create/edit agents
│   └── AnalyticsDashboard.tsx          # Metrics & logs
└── api/
    ├── agents/
    │   ├── [id].ts                      # Agent CRUD
    │   └── test.ts                      # Test agent
    ├── conversations/
    │   ├── [id].ts                      # Get conversation
    │   └── index.ts                     # List conversations
    └── twilio/
        ├── voice.ts                     # Incoming call webhook
        └── stream.ts                    # WebSocket handler
```

---

## 🎨 UI/UX Enhancements

### **Voice Chat Interface (Like Vapi)**

```tsx
<VoiceAgentChat>
  {/* Status indicator */}
  <VoiceStatus state={state} />

  {/* Waveform visualization */}
  <AudioWaveform isListening={isListening} isSpeaking={isSpeaking} />

  {/* Conversation transcript */}
  <TranscriptView messages={messages} />

  {/* Single button for push-to-talk or always-listening */}
  <VoiceButton
    mode={mode} // 'push-to-talk' | 'always-listening'
    onClick={toggle}
  />

  {/* Agent info */}
  <AgentCard agent={currentAgent} />
</VoiceAgentChat>
```

**States:**
- 🔴 Disconnected
- 🟡 Connecting...
- 🟢 Ready (idle)
- 🎤 Listening (user speaking)
- 🤔 Thinking (LLM processing)
- 🔊 Speaking (AI responding)
- ⏸️ Paused (interrupted)

---

## 📞 Example: Phone Call Flow

```
1. User dials: +1-555-DEVOPS (338-6771)
2. Twilio receives call → webhook to your server
3. Your server responds with TwiML:
   <Response>
     <Connect>
       <Stream url="wss://nexusops.voiceagent.finspot.in/stream" />
     </Connect>
   </Response>
4. WebSocket connection established
5. Bidirectional audio streaming starts:
   User Audio → Twilio → Your Server → Whisper STT → Ollama → ElevenLabs TTS → Your Server → Twilio → User
6. Real-time conversation continues
7. Call ends → save recording + transcript
```

---

## 🔧 Configuration

### **Environment Variables**

```bash
# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+15551234567

# Agent defaults
DEFAULT_VOICE_PROVIDER=elevenlabs
DEFAULT_LLM_PROVIDER=ollama
DEFAULT_LLM_MODEL=llama3.1:8b

# Storage
S3_BUCKET=voice-agent-recordings
POSTGRES_URL=postgresql://user:pass@localhost:5432/voiceagent
REDIS_URL=redis://localhost:6379
```

---

## 📊 Monitoring & Observability

### **Key Metrics**

1. **Latency Metrics:**
   - STT latency (target: <200ms)
   - LLM latency (target: <1s)
   - TTS latency (target: <300ms)
   - End-to-end latency (target: <1.5s)

2. **Quality Metrics:**
   - Word Error Rate (WER) for STT
   - Response relevance (user feedback)
   - Function call success rate

3. **Availability:**
   - Uptime %
   - Failed conversations
   - Service health (STT/LLM/TTS)

### **Alerts:**
- Latency > 3 seconds
- Error rate > 5%
- Service unavailable
- High concurrent calls (capacity)

---

## 💰 Cost Estimation

### **Monthly Costs (1000 calls/month, avg 5 min)**

| Service | Usage | Cost |
|---------|-------|------|
| Twilio Phone | 1000 calls × 5 min | $50 |
| Whisper STT | 5000 min @ $0.006/min | $30 |
| ElevenLabs TTS | ~500k chars @ $0.30/1k | $150 |
| Ollama LLM | Self-hosted (GPU) | $0 |
| Storage (S3) | 50GB recordings | $1 |
| **Total** | | **~$231/month** |

**Optimization:**
- Use self-hosted Piper TTS: Save $150/month
- Use self-hosted Whisper: Save $30/month
- **Optimized cost:** ~$51/month

---

## ✅ Success Criteria

Your Vapi-like platform is production-ready when:

- ✅ Natural voice conversations (no button clicking)
- ✅ <1.5s end-to-end latency
- ✅ Phone calls working (inbound + outbound)
- ✅ Multiple agents with different personalities
- ✅ Function calling works reliably
- ✅ Conversations logged and searchable
- ✅ Analytics dashboard showing metrics
- ✅ 99.9% uptime
- ✅ Handles 10+ concurrent calls

---

## 🎯 Next Steps

Want me to implement:

1. **Phase 1 (Streaming Pipeline)** - Make conversations feel natural?
2. **Phase 2 (Phone Integration)** - Add Twilio calling?
3. **Phase 3 (Agent Dashboard)** - Multi-agent management?
4. **All phases** - Full Vapi clone?

Let me know and I'll start building! 🚀
