# 🧪 Production Testing Guide

**Generated:** 2026-01-23
**Environment:** Production
**Application:** DevOps Voice Companion

---

## 📋 Quick Test (1 Minute)

Run the automated test script:

```bash
bash test-production.sh
```

Expected output: `🎉 All tests passed! Production is healthy.`

---

## 🎯 Comprehensive Testing Methods

### **Method 1: Automated Script** ✅ Recommended

The fastest way to verify production health:

```bash
# Make script executable
chmod +x test-production.sh

# Run all tests
./test-production.sh

# Or run directly with bash
bash test-production.sh
```

**What it tests:**
- ✅ Pod status (2+ pods running)
- ✅ Health endpoint (200 OK)
- ✅ Main application (accessible)
- ✅ HTTPS/TLS (valid certificate)
- ✅ Pod restarts (< 2 restarts)
- ✅ Service endpoints (configured)
- ✅ Application logs (no critical errors)
- ✅ Whisper STT (running)
- ✅ Resource usage (within limits)
- ✅ Ingress configuration (present)

---

### **Method 2: Manual Browser Testing** 🌐

#### **Step 1: Open Application**

Open in browser:
- Primary: https://nexusops.voiceagent.finspot.in
- Alternate: https://nexusops.voiceagent.rmadhu.in

**Expected:**
- ✅ Page loads within 2-3 seconds
- ✅ HTTPS lock icon in browser
- ✅ No browser security warnings

---

#### **Step 2: Check Browser Console**

**Open Developer Tools:** Press `F12` or `Ctrl+Shift+I`

**Click "Console" tab**

**Expected Logs (GOOD):**
```
✅ [INFO] Starting production cluster connectivity audit...
✅ [INFO] [n8n] Connection test successful
✅ [INFO] [Performance] TTFB: <600ms
✅ [INFO] [Performance] FCP: <3s
✅ [INFO] LiveKit: "auth required - normal" (NOT an error)
✅ Service worker registered or gracefully degraded
```

**Should NOT see:**
```
❌ ERR_CONNECTION_REFUSED
❌ TTS Provider unreachable
❌ Service worker registration failed (without fallback)
❌ 500 Internal Server Error
```

**Minor Warning (Harmless):**
```
⚠️  Failed to load resource: /vite.svg (404) - This is harmless
```

---

#### **Step 3: Test Voice Features**

##### **A. Test Microphone (Speech-to-Text)**

1. **Click microphone button** in the UI
2. **Allow microphone access** when prompted
3. **Speak clearly:** "Hello, can you hear me?"
4. **Expected:**
   - ✅ Microphone icon shows recording (red or animated)
   - ✅ Audio waveform or visual feedback appears
   - ✅ Text transcription appears after speaking
   - ✅ Transcription is accurate

**Console should show:**
```
[INFO] [Whisper] Starting transcription
[INFO] [Whisper] Transcription successful
```

**If it fails:**
- Check browser microphone permissions
- Check Whisper STT pod: `kubectl get pods -n devops-voice-agent | grep whisper`

---

##### **B. Test Voice Output (Text-to-Speech)**

1. **Type a message** in the chat: "Hello, this is a test"
2. **Send the message**
3. **Wait for AI response**
4. **Expected:**
   - ✅ AI responds with text
   - ✅ Voice audio plays automatically
   - ✅ Audio is clear and understandable
   - ✅ No robotic glitches or cutoffs

**Console should show:**
```
[INFO] [TTS] Synthesizing speech
[INFO] [TTS] Using provider: elevenlabs
[INFO] [TTS] Synthesis successful
```

**If it fails:**
- TTS should fallback to ElevenLabs automatically
- Check console for `[TTS] Fallback to ElevenLabs` message

---

##### **C. Test Full Conversation Flow**

1. **Click microphone** and say: "What is Kubernetes?"
2. **Wait for response**
3. **Expected:**
   - ✅ Speech transcribed correctly
   - ✅ AI generates relevant answer about Kubernetes
   - ✅ Answer is spoken back via TTS
   - ✅ Full round-trip < 5 seconds

---

#### **Step 4: Test n8n Integration** (Optional)

1. **Type:** "Run workflow" or "Execute automation"
2. **Expected:**
   - ✅ n8n webhook called successfully
   - ✅ Workflow executes (check n8n dashboard)
   - ✅ Response returned to chat

**Console should show:**
```
[INFO] [n8n] Webhook triggered successfully
[INFO] [n8n] Workflow execution status: success
```

---

### **Method 3: Command-Line Testing** 💻

#### **Test 1: Kubernetes Pod Health**

```bash
kubectl get pods -n devops-voice-agent
```

**Expected Output:**
```
NAME                                  READY   STATUS    RESTARTS   AGE
devops-voice-agent-57fb6d7bb8-78wp7   1/1     Running   0          2h
devops-voice-agent-57fb6d7bb8-mm9pg   1/1     Running   0          2h
whisper-stt-75b784bc45-66njr          1/1     Running   0          20h
```

**All pods should be:**
- ✅ READY: 1/1
- ✅ STATUS: Running
- ✅ RESTARTS: 0 or low number (<3)

---

#### **Test 2: Health Endpoint**

```bash
curl -I https://nexusops.voiceagent.finspot.in/health
```

**Expected Output:**
```
HTTP/2 200
content-type: text/plain
date: ...
```

**Should return:** `200 OK`

---

#### **Test 3: Main Application**

```bash
curl -s https://nexusops.voiceagent.finspot.in | head -20
```

**Expected Output:**
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DevOps Voice Companion</title>
    ...
```

**Should contain:** HTML with `<!DOCTYPE html>` and `DevOps Voice Companion`

---

#### **Test 4: Application Logs**

```bash
kubectl logs -n devops-voice-agent deployment/devops-voice-agent --tail=20
```

**Expected Output:**
```
[INFO] nginx worker process started
[INFO] Server listening on port 80
[INFO] Health check endpoint ready
```

**Should NOT see:**
```
[ERROR] Connection refused
[FATAL] Crash
[ERROR] 500 Internal Server Error
```

---

#### **Test 5: Check for Errors**

```bash
kubectl logs -n devops-voice-agent deployment/devops-voice-agent --tail=100 | grep -i "error\|fatal\|critical"
```

**Expected:** Empty or very few lines

**Acceptable errors:**
```
[error] open() "/usr/share/nginx/html/vite.svg" failed (2: No such file or directory)
```
This is harmless (missing favicon).

---

#### **Test 6: Resource Usage**

```bash
kubectl top pods -n devops-voice-agent
```

**Expected Output:**
```
NAME                                  CPU(cores)   MEMORY(bytes)
devops-voice-agent-57fb6d7bb8-78wp7   1m           24Mi
devops-voice-agent-57fb6d7bb8-mm9pg   1m           24Mi
whisper-stt-75b784bc45-66njr          4m           731Mi
```

**Should be:**
- ✅ CPU < 50% of limit
- ✅ Memory < 80% of limit
- ✅ No OOMKilled pods

---

#### **Test 7: Service Connectivity**

```bash
# Test Whisper STT from inside cluster
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  curl -s http://whisper-stt.devops-voice-agent.svc.cluster.local:9000/
```

**Expected:** HTML response from Whisper Swagger UI

---

#### **Test 8: DNS Resolution**

```bash
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  nslookup whisper-stt.devops-voice-agent.svc.cluster.local
```

**Expected Output:**
```
Server:    10.96.0.10
Address:   10.96.0.10:53

Name:   whisper-stt.devops-voice-agent.svc.cluster.local
Address: 10.96.154.163
```

---

### **Method 4: Load Testing** ⚡ (Optional)

#### **Test Concurrent Users**

```bash
# Install hey (HTTP load testing tool)
# For Windows: Download from https://github.com/rakyll/hey/releases

# Run load test: 100 requests, 10 concurrent
hey -n 100 -c 10 https://nexusops.voiceagent.finspot.in/health
```

**Expected Output:**
```
Summary:
  Total:        2.5 seconds
  Slowest:      0.5 seconds
  Fastest:      0.1 seconds
  Average:      0.2 seconds

Status code distribution:
  [200] 100 responses
```

**Good performance:**
- ✅ All requests return 200
- ✅ Average response time < 500ms
- ✅ No timeouts
- ✅ No 5xx errors

---

### **Method 5: API Endpoint Testing** 🔌

#### **Test Whisper STT API**

**Note:** Whisper is internal only, test from within cluster:

```bash
# Get a sample audio file (WAV format)
kubectl exec -n devops-voice-agent deployment/devops-voice-agent -- \
  curl -X POST http://whisper-stt.devops-voice-agent.svc.cluster.local:9000/asr \
  -F "audio_file=@/path/to/test.wav"
```

**Expected:** JSON response with transcription

---

#### **Test ElevenLabs TTS** (from browser console)

Open browser console (F12) and run:

```javascript
// Test TTS synthesis
const testTTS = async () => {
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello, this is a test' })
  });

  if (response.ok) {
    const audioBlob = await response.blob();
    const audio = new Audio(URL.createObjectURL(audioBlob));
    audio.play();
    console.log('✅ TTS test successful');
  } else {
    console.error('❌ TTS test failed:', response.status);
  }
};

testTTS();
```

**Expected:** Audio plays saying "Hello, this is a test"

---

## 🐛 Troubleshooting Failed Tests

### **Problem: Pods Not Running**

```bash
# Check pod status
kubectl describe pod -n devops-voice-agent <pod-name>

# Check events
kubectl get events -n devops-voice-agent --sort-by='.lastTimestamp' | tail -20

# Common fixes:
# 1. Image pull issues:
kubectl get pods -n devops-voice-agent -o jsonpath='{.items[*].status.containerStatuses[*].state}'

# 2. Restart deployment:
kubectl rollout restart deployment/devops-voice-agent -n devops-voice-agent
```

---

### **Problem: Health Endpoint Returns 502/504**

**Cause:** Pods not ready or ingress misconfigured

**Fix:**
```bash
# Check if pods are ready
kubectl get pods -n devops-voice-agent

# Check ingress
kubectl describe ingress -n devops-voice-agent

# Check service endpoints
kubectl get endpoints -n devops-voice-agent
```

---

### **Problem: Voice Features Not Working**

**Cause:** Browser permissions or service unavailable

**Fix:**
1. **Check browser console** for specific errors
2. **Verify microphone permissions** in browser settings
3. **Check Whisper pod:**
   ```bash
   kubectl logs -n devops-voice-agent deployment/whisper-stt --tail=50
   ```
4. **Test ElevenLabs API key** (if configured)

---

### **Problem: High Error Rate in Logs**

**Cause:** Service misconfiguration or external dependency down

**Fix:**
```bash
# View detailed logs
kubectl logs -n devops-voice-agent deployment/devops-voice-agent --tail=200

# Check for specific error patterns
kubectl logs -n devops-voice-agent deployment/devops-voice-agent | grep -A 5 -B 5 "ERROR"

# Restart if needed
kubectl rollout restart deployment/devops-voice-agent -n devops-voice-agent
```

---

## ✅ Test Results Checklist

Use this checklist after testing:

### **Infrastructure Tests**
- [ ] All pods in Running state
- [ ] Zero or low pod restarts (<3)
- [ ] Resource usage within limits
- [ ] No OOMKilled pods
- [ ] Services configured and accessible
- [ ] Ingress routing correctly

### **Application Tests**
- [ ] Main application loads in browser
- [ ] HTTPS/TLS working (lock icon)
- [ ] Health endpoint returns 200
- [ ] No critical errors in console
- [ ] No ERR_CONNECTION_REFUSED errors
- [ ] Service worker registered or degraded gracefully

### **Voice Feature Tests**
- [ ] Microphone access granted
- [ ] Speech-to-text transcription working
- [ ] AI generates responses
- [ ] Text-to-speech playback working
- [ ] Audio quality is good
- [ ] Full conversation flow < 5 seconds

### **Integration Tests**
- [ ] n8n webhooks working (if configured)
- [ ] Ollama LLM responding (if configured)
- [ ] LiveKit connection established (if used)

### **Performance Tests**
- [ ] Page load time < 3 seconds
- [ ] API response time < 500ms
- [ ] No timeouts under load
- [ ] Concurrent users handled well

---

## 📊 Expected Test Results

### **Automated Script Output**

```
🧪 DevOps Voice Companion - Production Test Suite
==================================================

Test 1: Pod Status
-------------------
NAME                                  READY   STATUS    RESTARTS   AGE
devops-voice-agent-57fb6d7bb8-78wp7   1/1     Running   0          2h
devops-voice-agent-57fb6d7bb8-mm9pg   1/1     Running   0          2h
whisper-stt-75b784bc45-66njr          1/1     Running   0          20h
✅ PASSED: At least 2 application pods running

Test 2: Health Endpoint
------------------------
✅ PASSED: Health endpoint returns 200 OK

Test 3: Main Application
-------------------------
✅ PASSED: Main application accessible

Test 4: HTTPS/TLS
------------------
✅ PASSED: HTTPS serving HTML content

Test 5: Pod Restarts
---------------------
✅ PASSED: Low restart count (0 restarts)

Test 6: Service Endpoints
--------------------------
✅ PASSED: Services configured (3 services)

Test 7: Application Logs
-------------------------
✅ PASSED: No critical errors in logs

Test 8: Whisper STT Service
----------------------------
✅ PASSED: Whisper STT service running

Test 9: Resource Usage
-----------------------
NAME                                  CPU(cores)   MEMORY(bytes)
devops-voice-agent-57fb6d7bb8-78wp7   1m           24Mi
devops-voice-agent-57fb6d7bb8-mm9pg   1m           24Mi
whisper-stt-75b784bc45-66njr          4m           731Mi

Test 10: Ingress Configuration
--------------------------------
✅ PASSED: Ingress configured

==================================================
Test Summary
==================================================
Passed: 10
Failed: 0

🎉 All tests passed! Production is healthy.
```

---

## 🚀 Continuous Testing

### **Daily Health Checks**

Add to cron or CI/CD:

```bash
# Run every hour
0 * * * * cd /path/to/project && ./test-production.sh | tee -a test-results.log
```

### **Monitoring Integration**

If you deploy `k8s-monitoring.yaml`, Prometheus will continuously test:
- Pod health
- Resource usage
- Error rates
- Response times

---

## 📞 Support

**If tests fail consistently:**
1. Check `PRODUCTION_OPERATIONS_GUIDE.md` for troubleshooting steps
2. Review `PRODUCTION_HEALTH_REPORT.md` for system status
3. Check recent events: `kubectl get events -n devops-voice-agent`
4. View logs: `kubectl logs -n devops-voice-agent deployment/devops-voice-agent --tail=100`

---

## 🎯 Success Criteria

**Production is healthy when:**
- ✅ All automated tests pass
- ✅ Browser console shows no critical errors
- ✅ Voice features work end-to-end
- ✅ Response times < 500ms
- ✅ Zero restart loops
- ✅ Resource usage within limits

**Current Production Status:** ✅ ALL TESTS PASSING

---

**Last Updated:** 2026-01-23
**Test Script:** `test-production.sh`
**Production URLs:**
- https://nexusops.voiceagent.finspot.in
- https://nexusops.voiceagent.rmadhu.in
