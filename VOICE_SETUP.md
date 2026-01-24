# Voice Configuration Guide

## 🎤 Voice Input/Output Setup

Your NexusOps platform supports multiple TTS (Text-to-Speech) providers for AI voice responses:

### Option 1: ElevenLabs (Recommended - High Quality)
1. Sign up at https://elevenlabs.io/
2. Get your API key from Settings
3. Add to `.env`:
```bash
VITE_ELEVENLABS_API_KEY="your_api_key_here"
VITE_ELEVENLABS_VOICE_ID="21m00Tcm4TlvDq8ikWAM"  # Rachel (default)
```

### Option 2: Cartesia (Fast & Affordable)
1. Sign up at https://cartesia.ai/
2. Get your API key
3. Add to `.env`:
```bash
VITE_CARTESIA_API_KEY="your_api_key_here"
VITE_CARTESIA_VOICE_ID="a0e99841-438c-4a64-b679-ae501e7d6091"  # Barbershop Man
```

### Option 3: Self-Hosted Piper TTS (Free)
1. Install Piper TTS: https://github.com/rhasspy/piper
2. Run the server:
```bash
docker run -p 5500:5500 rhasspy/piper:latest
```
3. Add to `.env`:
```bash
VITE_TTS_PROVIDER="piper"
VITE_TTS_URL="http://localhost:5500"
```

### Option 4: Browser Built-in (Fallback - No Setup)
The platform will automatically fall back to browser's native speech synthesis if no TTS provider is configured.

## 🔧 Current Configuration

Check your current TTS status:
1. Open the dashboard at `http://localhost:8082/`
2. Click on the **Voice Room** panel
3. Click the **Settings** icon (gear)
4. You'll see the TTS provider status

## 🎯 Quick Fix (Browser TTS)

If you just want to test voice immediately without any setup:

1. The platform will automatically use your browser's built-in TTS
2. Join a voice room
3. The AI will respond with synthesized voice
4. Quality varies by browser (Chrome/Edge recommended)

## 🚀 Recommended Setup

For production use, I recommend **ElevenLabs**:
- Highest quality voice
- Natural-sounding responses
- Multiple voice options
- Free tier: 10,000 characters/month

**Recommended Male Voice - Adam (Authoritative & Professional)**

Add these to your `.env`:
```bash
VITE_ELEVENLABS_API_KEY="your_key"
VITE_ELEVENLABS_VOICE_ID="pNInz6obpgDQGcFmaJgB"  # Adam - Deep, authoritative male
```

**Other Male Voice Options:**
- **Antoni** (`ErXwobaYiN019PkySvjV`) - Calm, reassuring
- **Josh** (`TxGEqnHWrfWFTfGW9XjX`) - Young, energetic
- **Arnold** (`VR6AewLTigWG4xSOukaG`) - Strong, commanding

Then restart the dev server:
```bash
npm run dev
```
