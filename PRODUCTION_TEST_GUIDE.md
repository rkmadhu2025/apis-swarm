# 🌐 Production Testing Guide

**Date**: 2026-01-24
**Environment**: Production Kubernetes Cluster
**Status**: ✅ **DEPLOYMENT ACTIVE**

---

## 🎯 Production URLs

### **Primary URL** (Recommended):
```
https://nexusops.voiceagent.rmadhu.in
```

### **Alternate URL**:
```
https://nexusops.voiceagent.finspot.in
```

### **Supporting Services**:
```
Whisper STT:  https://whisper.voiceagent.rmadhu.in
              https://whisper.voiceagent.finspot.in
Ollama LLM:   https://ollama.finspot.in
n8n:          https://n8n.finspot.in
LiveKit:      wss://livekit.rmadhu.in
```

---

## ✅ Production Status

### **Deployment Status**: 🟢 **RUNNING**

```
Namespace: devops-voice-agent
Pods Running: 3/3 ✅

Pod Details:
├─ devops-voice-agent-7b669f6945-8slqd  [1/1 Running] 21h uptime
├─ devops-voice-agent-7b669f6945-9nbzz  [1/1 Running] 21h uptime
└─ whisper-stt-75b784bc45-66njr         [1/1 Running] 43h uptime

Replicas: 2 (High Availability) ✅
Restarts: 0 (Stable) ✅
Age: 21-43 hours (Healthy) ✅
```

### **Ingress Status**: 🟢 **CONFIGURED**

```
Ingress Controller: nginx
LoadBalancer IP: 172.16.0.56
Ports: 80 (HTTP), 443 (HTTPS)
SSL/TLS: ✅ Configured (self-signed/internal CA)
```

### **HTTP Response**: 🟢 **HEALTHY**

```
Status: 200 OK ✅
Content-Length: 4.2 KB
Security Headers: ✅ Configured
  ├─ X-Frame-Options: SAMEORIGIN
  ├─ X-Content-Type-Options: nosniff
  ├─ X-XSS-Protection: 1; mode=block
  ├─ Referrer-Policy: no-referrer-when-downgrade
  └─ Strict-Transport-Security: max-age=31536000
```

---

## 🧪 Production Testing Steps

### **Step 1: Access Production URL**

**Open in your browser**:
```
https://nexusops.voiceagent.rmadhu.in
```

**Expected**:
- ✅ Page loads (may show SSL warning if using internal CA)
- ✅ Click "Advanced" → "Proceed" if SSL warning appears
- ✅ DevOps Voice Companion interface appears

---

### **Step 2: Navigate to Voice Assistant**

**Scroll down** to find:

**Option A: Real-Time Voice Assistant** (NEW)
- Look for section with green "NEW" badge
- Full streaming pipeline demo

**Option B: DevOps AI Chatbot**
- Traditional chat with manual voice
- Located in middle of page

---

### **Step 3: Test Voice Assistant**

#### **For Real-Time Voice Assistant**:

1. **Click**: "Start Voice Assistant"

2. **Grant Permissions**:
   - Allow microphone access when prompted
   - Allow any other permissions requested

3. **Wait for Ready**:
   - Status should show "Idle"
   - Microphone level bar should appear
   - Volume indicator should move with sound

4. **Speak Clearly**: "What is Kubernetes?"

5. **Observe**:
   ```
   Expected Flow (1-3 seconds):
   ├─ Volume bar responds to voice ✅
   ├─ Status: "Listening" ✅
   ├─ Transcription appears ✅
   ├─ Status: "Thinking" ✅
   ├─ AI response appears token-by-token ✅
   ├─ Status: "Speaking" ✅
   └─ Audio plays (if ElevenLabs configured) ✅
   ```

---

### **Step 4: Test Additional Scenarios**

#### **Test 1: Follow-up Context**
```
First: "What is Docker?"
Then:  "How do I install it?"

Expected: AI remembers "it" refers to Docker ✅
```

#### **Test 2: DevOps Specific**
```
Ask: "Show me a Kubernetes deployment YAML"

Expected: Code example with explanation ✅
```

#### **Test 3: Technical Question**
```
Ask: "Explain the difference between pods and containers"

Expected: Detailed technical explanation ✅
```

#### **Test 4: Traditional Chat Mode**
```
1. Scroll to "DevOps AI Chatbot"
2. Type: "What is CI/CD?"
3. Click send or press Enter

Expected: Text response with RAG knowledge ✅
```

---

## 📊 Expected Production Performance

### **With Production Infrastructure**:

| Component | Expected Latency | Notes |
|-----------|------------------|-------|
| VAD Detection | 50-100ms | Browser-based (fast) |
| STT (Whisper) | 500-1000ms | Self-hosted in cluster |
| LLM (Ollama) | 500-1500ms | Remote qwen2.5-coder:7b |
| TTS (ElevenLabs) | 100-200ms | Cloud service |
| **Total End-to-End** | **1-3 seconds** | ✅ Acceptable |

### **Performance Notes**:
- First request may be slightly slower (caching)
- Subsequent requests faster
- Network latency may vary
- Remote Ollama adds ~200-500ms vs local

---

## 🔍 What to Check

### **1. Browser Console** (F12 → Console):

#### **Success Indicators**:
```
✅ [INFO] Voice assistant started
✅ [DEBUG] VAD: Speech detected
✅ [DEBUG] StreamingSTT: Transcription complete
✅ [DEBUG] StreamingLLM: Starting stream
✅ [DEBUG] StreamingLLM: First token received
✅ [DEBUG] StreamingTTS: Audio chunk received
✅ [INFO] End-to-end latency: XXXms
```

#### **Acceptable Warnings** (can ignore):
```
⚠️ Service Worker registration (if present)
⚠️ Font loading warnings
⚠️ Third-party script warnings
```

#### **Critical Errors** (report if seen):
```
❌ Failed to fetch
❌ Network error
❌ Authentication failed
❌ CORS error
❌ 500 Internal Server Error
```

---

### **2. Network Tab** (F12 → Network):

**Check for**:
```
✅ Requests to ollama.finspot.in → 200 OK
✅ Requests to whisper.voiceagent.rmadhu.in → 200 OK
✅ WebSocket connections → Status: 101 Switching Protocols
✅ API calls → 200/201 responses
❌ No 4xx/5xx errors (except expected 401 before auth)
```

---

### **3. Application Tab** (F12 → Application):

**Check**:
```
✅ LocalStorage populated with session data
✅ Cookies set (if authentication used)
✅ Service Worker registered (if implemented)
```

---

## 🐛 Production Troubleshooting

### **Issue: SSL Certificate Warning**

**Symptom**:
```
"Your connection is not private"
"NET::ERR_CERT_AUTHORITY_INVALID"
```

**Cause**: Self-signed or internal CA certificate

**Fix** (for testing):
```
1. Click "Advanced"
2. Click "Proceed to nexusops.voiceagent.rmadhu.in (unsafe)"
3. Page should load
```

**Note**: This is normal for internal deployments. For production, install proper SSL certificate.

---

### **Issue: "Microphone not accessible"**

**Symptom**:
```
Error: Permission denied
or
Microphone access blocked
```

**Fix**:
```
1. Check browser address bar for blocked icon
2. Click it and set Microphone to "Allow"
3. Refresh page (F5)
4. Try again

Alternative:
- Try HTTPS (required for microphone)
- Try different browser (Chrome/Edge recommended)
- Check system microphone permissions
```

---

### **Issue: "Voice assistant not responding"**

**Symptom**:
```
Status stuck on "Listening" or "Thinking"
No response after speaking
```

**Checks**:
```bash
# Check Ollama connectivity:
curl -k https://ollama.finspot.in/api/tags \
  -u "ollama:W9QwZCxLzudcCegW"

# Check Whisper STT:
curl -k https://whisper.voiceagent.rmadhu.in/health

# Check pod logs:
kubectl logs -f deployment/devops-voice-agent -n devops-voice-agent

# Check pod status:
kubectl get pods -n devops-voice-agent
```

**Common Fixes**:
1. Restart pods if needed:
   ```bash
   kubectl rollout restart deployment/devops-voice-agent -n devops-voice-agent
   ```

2. Check service endpoints:
   ```bash
   kubectl get endpoints -n devops-voice-agent
   ```

---

### **Issue: "Slow response times"**

**Symptom**:
```
Response takes > 5 seconds
Latency metrics show high numbers
```

**Investigation**:
```bash
# Check pod resources:
kubectl top pods -n devops-voice-agent

# Check pod logs for slow queries:
kubectl logs deployment/devops-voice-agent -n devops-voice-agent --tail=100

# Check Ollama performance:
# (Remote Ollama may be slower if network latency high)
```

**Optimization**:
1. Use smaller LLM model for faster responses
2. Enable caching
3. Optimize network path to Ollama
4. Consider local Ollama deployment

---

### **Issue: "No audio playback"**

**Symptom**:
```
Transcription works
AI responds
But no voice heard
```

**Checks**:
```
1. ElevenLabs API key configured?
2. Browser console shows TTS errors?
3. Speakers/headphones working?
4. Volume not muted?
5. Browser allows audio autoplay?
```

**Test ElevenLabs**:
```bash
curl https://api.elevenlabs.io/v1/voices \
  -H "xi-api-key: YOUR_ELEVENLABS_KEY"

# Should return list of voices
```

---

## 📋 Production Test Checklist

### **Pre-Test Setup**:
- [ ] Production URL accessible
- [ ] SSL certificate accepted (or bypassed for testing)
- [ ] Browser supports WebRTC (Chrome/Edge recommended)
- [ ] Microphone available and working
- [ ] Network allows WebSocket connections

### **Basic Functionality**:
- [ ] Page loads successfully
- [ ] No console errors on load
- [ ] Voice assistant section visible
- [ ] "Start Voice Assistant" button works
- [ ] Microphone permission granted
- [ ] Volume indicator responds to sound
- [ ] Status changes correctly (Idle → Listening → Thinking → Speaking)

### **Voice Pipeline**:
- [ ] VAD detects speech
- [ ] Speech transcribed correctly
- [ ] AI responds with relevant answer
- [ ] Response time acceptable (< 3 seconds)
- [ ] Audio playback works (if configured)
- [ ] Conversation history shown
- [ ] Latency metrics displayed

### **Advanced Features**:
- [ ] Context preserved between questions
- [ ] Multiple conversations work
- [ ] Interruption handling (speak while AI talking)
- [ ] Error recovery (graceful failures)
- [ ] Traditional chat mode works
- [ ] RAG knowledge base accessed

### **Performance**:
- [ ] First request < 5 seconds
- [ ] Subsequent requests < 3 seconds
- [ ] No memory leaks (test multiple conversations)
- [ ] Multiple tabs/users work (if testing concurrency)

### **Security**:
- [ ] HTTPS enforced
- [ ] Security headers present
- [ ] No credentials in client-side code
- [ ] CORS properly configured
- [ ] Rate limiting works (optional test)

---

## 📊 Record Production Test Results

**Test Date**: ____________
**Tester**: ____________
**Browser**: ____________
**URL Used**: nexusops.voiceagent.rmadhu.in

### **Performance Metrics**:

| Metric | Result | Target | Status |
|--------|--------|--------|--------|
| Page Load Time | ___ms | <3000ms | ⏳ |
| VAD Detection | ___ms | <100ms | ⏳ |
| STT Complete | ___ms | <1000ms | ⏳ |
| LLM First Token | ___ms | <1500ms | ⏳ |
| LLM Complete | ___ms | <3000ms | ⏳ |
| TTS First Audio | ___ms | <200ms | ⏳ |
| **End-to-End** | ___ms | **<3000ms** | ⏳ |

### **Test Results**:

| Test Scenario | Result | Notes |
|---------------|--------|-------|
| Basic voice query | ⏳ PASS/FAIL | |
| Follow-up context | ⏳ PASS/FAIL | |
| Code generation | ⏳ PASS/FAIL | |
| Traditional chat | ⏳ PASS/FAIL | |
| Error handling | ⏳ PASS/FAIL | |
| **Overall** | ⏳ **PASS/FAIL** | |

### **Issues Found**:
```
1. ________________________________
2. ________________________________
3. ________________________________
```

### **Recommendations**:
```
1. ________________________________
2. ________________________________
3. ________________________________
```

---

## 📸 Screenshots Checklist

**Take screenshots of**:
- [ ] Main page loaded
- [ ] Voice assistant in "Speaking" state
- [ ] Conversation history with responses
- [ ] Latency metrics panel
- [ ] Browser console (no errors)
- [ ] Network tab (successful requests)

---

## ✅ Production Readiness Criteria

**Production deployment is successful when**:

### **Must Have** (Critical):
- ✅ All pods running (0 restarts)
- ✅ Ingress accessible
- ✅ HTTPS working
- ✅ Voice assistant functional
- ✅ No critical errors

### **Should Have** (Important):
- ✅ Performance within targets (< 3s end-to-end)
- ✅ Security headers configured
- ✅ Error handling works
- ✅ Logs accessible
- ✅ Monitoring configured

### **Nice to Have** (Optional):
- ✅ Load balancing working (2 replicas)
- ✅ Auto-scaling configured
- ✅ Alerts set up
- ✅ Backup/disaster recovery plan
- ✅ Documentation complete

---

## 🚀 Post-Test Actions

### **If All Tests Pass**:
```
✅ Production deployment successful!
✅ Voice assistant working in production
✅ Performance acceptable
✅ Ready for users

Next Steps:
1. Document test results ✓
2. Share access with stakeholders
3. Monitor usage and performance
4. Plan for scaling if needed
5. Schedule regular health checks
```

### **If Tests Fail**:
```
📋 Document specific failures
🔍 Check logs for errors
💬 Review troubleshooting section
🔧 Apply fixes
🔄 Re-deploy if needed
🧪 Re-test
```

---

## 📞 Support Information

### **Quick Commands**:

```bash
# Check pod status:
kubectl get pods -n devops-voice-agent

# View logs:
kubectl logs -f deployment/devops-voice-agent -n devops-voice-agent

# Restart deployment:
kubectl rollout restart deployment/devops-voice-agent -n devops-voice-agent

# Check ingress:
kubectl get ingress -n devops-voice-agent

# Check services:
kubectl get svc -n devops-voice-agent

# Describe pod for details:
kubectl describe pod <pod-name> -n devops-voice-agent
```

### **Log Locations**:
```
Application Logs: kubectl logs
Nginx Logs: Check ingress controller logs
Ollama Logs: Check ollama service logs
n8n Logs: Check n8n service logs
```

---

## 🎯 Production Test Summary

**Current Status**: 🟢 **DEPLOYED & RUNNING**

**Production URLs**:
- Primary: https://nexusops.voiceagent.rmadhu.in ✅
- Alternate: https://nexusops.voiceagent.finspot.in ✅

**Deployment Health**:
- Pods: 3/3 Running ✅
- Uptime: 21-43 hours ✅
- Restarts: 0 ✅
- HTTP Status: 200 OK ✅

**Ready for Testing**: ✅ **YES**

---

## 🎉 Start Production Testing!

**Your production URL**: https://nexusops.voiceagent.rmadhu.in

**Next Steps**:
1. Open the URL in your browser
2. Accept SSL certificate warning (if any)
3. Test the voice assistant
4. Record your results
5. Report back!

---

**Good luck with production testing!** 🚀

Let me know your results or if you encounter any issues!
