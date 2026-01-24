# 🧪 Local Testing Guide

**Goal**: Test voice assistant locally before production deployment

---

## 📋 Current Status

**What's Working**:
- ✅ Frontend built (2.3MB)
- ✅ All voice components implemented
- ✅ Environment variables configured
- ✅ Security checks passed

**What's Missing**:
- ❌ Ollama service not running (CRITICAL)
- ⚠️ n8n not running (optional)

---

## 🚀 Step-by-Step Setup

### Step 1: Install Ollama (if not installed)

**Check if Ollama is already installed**:
```bash
ollama --version
```

If not installed, follow these instructions:

#### **Windows**:
```bash
# Download from official site
# Visit: https://ollama.ai/download/windows
# Run the installer
# Or use winget:
winget install Ollama.Ollama
```

#### **macOS**:
```bash
# Download from official site
curl -fsSL https://ollama.com/install.sh | sh

# Or use Homebrew
brew install ollama
```

#### **Linux**:
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

---

### Step 2: Start Ollama Service

**Option A: Start as Service (Recommended)**:
```bash
# Windows/Mac - Ollama runs automatically after install
# Check if running:
curl http://localhost:11434/api/tags

# If not running, start it:
ollama serve
```

**Option B: Run in Terminal** (for debugging):
```bash
# Open a new terminal window and run:
ollama serve

# Keep this terminal open - Ollama is now running
```

**Verify Ollama is Running**:
```bash
# Should return JSON with model list:
curl http://localhost:11434/api/tags
```

Expected output:
```json
{"models":[]}
```

---

### Step 3: Pull Required Model

**Pull llama2 model** (7B parameters, ~4GB download):
```bash
ollama pull llama2

# This will take 5-10 minutes depending on internet speed
# You'll see progress like:
# pulling manifest
# pulling 8934d96d3f08... 100% ▕████████████████▏ 3.8 GB
# pulling 8c17c2ebb0ea... 100% ▕████████████████▏ 7.0 KB
# ...
# success
```

**Alternative: Smaller/Faster Models**:
```bash
# For faster testing (smaller model):
ollama pull llama2:7b-chat

# For better quality (larger model):
ollama pull llama2:13b

# For fastest (tiny model):
ollama pull tinyllama
```

**Verify Model Downloaded**:
```bash
ollama list

# Expected output:
# NAME                ID              SIZE    MODIFIED
# llama2:latest       78e26419b446    3.8 GB  2 minutes ago
```

---

### Step 4: Test Ollama

**Quick test**:
```bash
# Test the model works:
ollama run llama2 "What is Kubernetes?"

# Should respond with text about Kubernetes
# Press Ctrl+D or type /bye to exit
```

**Test via API** (what our app uses):
```bash
# Test streaming API:
curl -X POST http://localhost:11434/api/generate -d '{
  "model": "llama2",
  "prompt": "What is Docker?",
  "stream": false
}'

# Should return JSON with response
```

---

### Step 5: Start Development Server

```bash
# Make sure you're in the project directory
cd /c/Users/RajkumarMadhuFinspot/Desktop/devops-voice-companion

# Start the dev server
npm run dev

# You should see:
# VITE v5.x.x  ready in xxx ms
# ➜  Local:   http://localhost:5173/
# ➜  Network: use --host to expose
```

**Keep this terminal open** - the dev server is now running.

---

### Step 6: Test Voice Assistant

**Open browser and test**:

1. **Open**: http://localhost:5173

2. **Scroll to**: "Real-Time Voice Assistant" section

3. **Click**: "Start Voice Assistant"

4. **Grant microphone permissions** when prompted

5. **Speak**: "What is Kubernetes?"

6. **Observe**:
   - ✅ VAD detects your voice
   - ✅ Transcription appears in real-time
   - ✅ AI response generates token-by-token
   - ✅ Audio plays back (if ElevenLabs configured)

---

### Step 7: Verify Each Component

#### ✅ **1. Voice Activity Detection (VAD)**
**Test**: Start voice mode and watch volume meter
- Should see volume bar move when you speak
- Should show "Listening" state

#### ✅ **2. Speech-to-Text (STT)**
**Test**: Speak a sentence
- Partial transcription should appear
- Final transcription after you stop speaking
- Check console for: `[StreamingSTT] Transcription complete`

#### ✅ **3. Language Model (LLM)**
**Test**: Watch AI response
- First token should appear within 300ms
- Tokens stream in real-time
- Check console for: `[StreamingLLM] First LLM token received`

#### ✅ **4. Text-to-Speech (TTS)**
**Test**: Listen for AI voice
- Audio should start playing quickly
- Check console for: `[StreamingTTS] Audio chunk received`

---

### Step 8: Check Browser Console

**Open Developer Tools** (F12) and check for:

**Success Indicators**:
```
[INFO] [n8n] Connection test successful
[DEBUG] [StreamingLLM] Starting stream
[DEBUG] [StreamingLLM] First LLM token received { latency: 150ms }
[DEBUG] [StreamingTTS] Audio chunk received { size: 4096 }
[INFO] [Metrics] End-to-end latency { latency: 850ms }
```

**No Errors Should Appear** (except optional service warnings)

---

### Step 9: Test Different Profiles

**Edit `.env` to test different performance profiles**:

```bash
# Ultra-Fast (requires OpenAI + Deepgram):
VITE_LATENCY_PROFILE=ultra-fast

# Balanced (Ollama + optional Deepgram):
VITE_LATENCY_PROFILE=balanced

# Cost-Optimized (all self-hosted):
VITE_LATENCY_PROFILE=cost-optimized
```

**Restart dev server** after changing .env:
```bash
# Ctrl+C to stop
npm run dev
```

---

## 📊 Expected Performance (Local Testing)

### With Ollama (Self-Hosted):

| Component | Expected Latency | Status |
|-----------|------------------|--------|
| VAD Detection | 50-100ms | ✅ Should be fast |
| STT (Whisper local) | 500-1000ms | ⏳ If running Whisper |
| STT (Deepgram cloud) | 200-400ms | ⚡ If API key set |
| **LLM (Ollama)** | **300-800ms** | ✅ Main test |
| TTS (ElevenLabs) | 100-200ms | ⚡ If API key set |
| **Total** | **1-2 seconds** | ✅ Expected |

### Notes:
- First request may be slower (model loading)
- Subsequent requests faster (model in memory)
- GPU speeds up Ollama significantly
- CPU-only Ollama is slower but works

---

## 🐛 Troubleshooting

### Issue: "Ollama not accessible"

**Check 1**: Is Ollama running?
```bash
curl http://localhost:11434/api/tags
```

**Fix**: Start Ollama
```bash
ollama serve
```

---

### Issue: "Model not found"

**Check**: List models
```bash
ollama list
```

**Fix**: Pull model
```bash
ollama pull llama2
```

---

### Issue: "Microphone access denied"

**Fix**:
- Check browser permissions
- Click lock icon in address bar
- Allow microphone access
- Refresh page

---

### Issue: "LLM response very slow"

**Possible causes**:
1. **CPU-only** (no GPU) - Expected, slower but works
2. **First request** - Model loading, wait ~30 seconds
3. **Large model** - Use smaller: `ollama pull llama2:7b-chat`

**Check Ollama logs**:
```bash
# In terminal where ollama serve is running
# Look for model loading messages
```

---

### Issue: "No audio playback"

**Check**:
1. ElevenLabs API key set in `.env`?
2. Check browser console for TTS errors
3. Verify speakers/headphones working

**Test ElevenLabs**:
```bash
# Check API key valid:
curl https://api.elevenlabs.io/v1/voices \
  -H "xi-api-key: YOUR_KEY"
```

---

## ✅ Success Checklist

After testing, verify:

### Core Functionality:
- [ ] Ollama service running
- [ ] Dev server starts without errors
- [ ] Voice assistant page loads
- [ ] Microphone permissions granted
- [ ] VAD detects voice
- [ ] Speech transcribes correctly
- [ ] AI responds with relevant answer
- [ ] Audio plays (if TTS configured)

### Performance:
- [ ] First token < 1 second
- [ ] Total response < 3 seconds (acceptable for local)
- [ ] No memory leaks (check Task Manager)
- [ ] Multiple conversations work

### Console Logs:
- [ ] No critical errors
- [ ] Latency metrics logged
- [ ] All services connected

---

## 📝 Test Scenarios

### Scenario 1: Basic Question
```
Say: "What is Docker?"
Expected:
- Transcription appears
- AI explains Docker
- Response takes 1-3 seconds
```

### Scenario 2: Follow-up Question
```
Say: "How do I install it?"
Expected:
- Context preserved (knows "it" = Docker)
- Relevant installation instructions
```

### Scenario 3: Technical Question
```
Say: "Explain Kubernetes pods"
Expected:
- Detailed technical answer
- DevOps-specific knowledge shown
```

### Scenario 4: Error Handling
```
Test: Stop Ollama mid-conversation
Expected:
- Clear error message
- Graceful failure
- No app crash
```

---

## 🎯 When Testing is Complete

**If all tests pass**:
✅ Voice assistant works locally!
✅ Ready for production deployment

**Next steps**:
1. Document any issues found
2. Fix any problems
3. Re-test
4. Proceed to production deployment

**If tests fail**:
📋 Review troubleshooting section
🔍 Check logs for specific errors
💬 Share error messages for help

---

## 📊 Performance Benchmarks

**Record your actual latencies**:

| Test | Your Result | Target | Status |
|------|-------------|--------|--------|
| VAD Detection | ___ms | <100ms | ⏳ |
| STT Complete | ___ms | <1000ms | ⏳ |
| LLM First Token | ___ms | <800ms | ⏳ |
| LLM Complete | ___ms | <3000ms | ⏳ |
| TTS First Audio | ___ms | <200ms | ⏳ |
| **End-to-End** | ___ms | **<2000ms** | ⏳ |

**How to measure**:
- Open browser DevTools (F12)
- Go to Console tab
- Look for `[Metrics]` logs
- Record latency values

---

## 🚀 After Successful Testing

**You're ready for production when**:
- ✅ All core functionality works
- ✅ Performance acceptable
- ✅ No critical errors
- ✅ Multiple tests successful

**Next**:
1. Stop local services
2. Prepare production deployment
3. Build Docker image
4. Deploy to Kubernetes

---

## 💡 Tips

**Faster Testing**:
```bash
# Use smaller model for faster responses:
ollama pull tinyllama

# Update .env:
VITE_OLLAMA_MODEL=tinyllama

# Restart dev server
```

**Better Quality**:
```bash
# Use larger model (if you have GPU):
ollama pull llama2:13b

# Update .env:
VITE_OLLAMA_MODEL=llama2:13b
```

**Save Costs**:
```bash
# Don't use cloud services during local testing
# Comment out in .env:
# VITE_DEEPGRAM_API_KEY=
# VITE_OPENAI_API_KEY=

# Will use free self-hosted alternatives
```

---

**Ready to start? Let's begin with Step 1!**

Say "start" when you're ready to begin Ollama installation and setup!
